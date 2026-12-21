"""Prespecified rule: maximize mean inner-tuned outer ROC AUC; prefer logistic
within one standard error. Optimize sensitivity at >=90% OOF specificity."""

import hashlib, json, time, pickle, sys
from pathlib import Path
import pandas as pd, numpy as np, optuna
from sklearn import metrics as m
from sklearn.model_selection import (
    train_test_split,
    RepeatedStratifiedKFold,
    cross_val_score,
    cross_val_predict,
)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.feature_selection import VarianceThreshold
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.ensemble import (
    RandomForestClassifier,
    ExtraTreesClassifier,
    GradientBoostingClassifier,
    VotingClassifier,
    StackingClassifier,
)
from sklearn.neural_network import MLPClassifier
from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from xgboost import XGBClassifier
from lightgbm import LGBMClassifier
from catboost import CatBoostClassifier

optuna.logging.set_verbosity(optuna.logging.WARNING)
root = Path(__file__).parent
source = root / "data.csv"
digest = hashlib.sha256(source.read_bytes()).hexdigest()
assert digest == "3487b754ff02c93cdc8a18afafe223961d9cfbfdb932e57483e52581042767d7"
df = pd.read_csv(source)
features = df.drop(columns=["ID", "Diagnosis"])
assert (
    df.ID.is_unique
    and not features.duplicated().any()
    and np.isfinite(features).all().all()
)
X, T, y, t = train_test_split(
    features.values,
    (df.Diagnosis == "M").astype(int).values,
    test_size=0.2,
    random_state=42,
    stratify=df.Diagnosis,
)
dev = pd.DataFrame(X, columns=features.columns)
dev.describe().T.assign(
    outliers=((dev - dev.mean()).abs() > 3 * dev.std()).sum()
).to_csv(root / "summary.csv")
dev.corr().to_csv(root / "correlation.csv")


def models(k):
    lr = LogisticRegression(C=[0.1, 1][k], max_iter=2000)
    rf = RandomForestClassifier(
        n_estimators=60, max_depth=[4, None][k], random_state=42
    )
    pair = [("lr", lr), ("rf", rf)]
    return dict(
        Logistic=lr,
        SVM=SVC(C=[1, 10][k]),
        Forest=rf,
        ExtraTrees=ExtraTreesClassifier(random_state=42, max_depth=[6, None][k]),
        XGBoost=XGBClassifier(n_estimators=50, max_depth=2 + k, n_jobs=1),
        LightGBM=LGBMClassifier(n_jobs=1, verbosity=-1, num_leaves=5 + 5 * k),
        CatBoost=CatBoostClassifier(
            iterations=60,
            depth=3 + k,
            verbose=False,
            allow_writing_files=False,
            thread_count=1,
        ),
        Gradient=GradientBoostingClassifier(max_depth=1 + k, random_state=42),
        MLP=MLPClassifier(
            hidden_layer_sizes=(16 + 16 * k,),
            solver="lbfgs",
            max_iter=500,
            random_state=42,
        ),
        Voting=VotingClassifier(pair, voting="soft"),
        Stacking=StackingClassifier(pair, final_estimator=LogisticRegression(), cv=3),
    )


def tune(name, x, z):
    def pipe(k):
        return make_pipeline(VarianceThreshold(), StandardScaler(), models(k)[name])

    study = optuna.create_study(
        direction="maximize", sampler=optuna.samplers.GridSampler({"k": [0, 1]})
    )
    study.optimize(
        lambda trial: cross_val_score(
            pipe(trial.suggest_int("k", 0, 1)),
            x,
            z,
            cv=3,
            scoring="roc_auc",
            error_score="raise",
        ).mean(),
        n_trials=2,
    )
    return pipe(study.best_params["k"])


def metrics(z, p, h):
    b = p >= h
    tn, fp, fn, tp = m.confusion_matrix(z, b).ravel().tolist()
    return dict(
        auc=m.roc_auc_score(z, p),
        ap=m.average_precision_score(z, p),
        sensitivity=tp / (tp + fn),
        specificity=tn / (tn + fp),
        ppv=tp / max(1, tp + fp),
        npv=tn / max(1, tn + fn),
        f1=m.f1_score(z, b),
        balanced=m.balanced_accuracy_score(z, b),
        mcc=m.matthews_corrcoef(z, b),
        brier=m.brier_score_loss(z, p),
        matrix=[tn, fp, fn, tp],
    )


results = {}
for name in models(0):
    runs = []
    for i, j in RepeatedStratifiedKFold(n_splits=3, n_repeats=2, random_state=42).split(
        X, y
    ):
        a = CalibratedClassifierCV(tune(name, X[i], y[i]), cv=3, ensemble=False).fit(
            X[i], y[i]
        )
        start = time.perf_counter()
        p = a.predict_proba(X[j])[:, 1]
        runs.append(
            dict(
                ms=(time.perf_counter() - start) * 1000,
                size=len(pickle.dumps(a)),
                train=m.roc_auc_score(y[i], a.predict_proba(X[i])[:, 1]),
                **metrics(y[j], p, 0.5),
            )
        )
    scores = pd.DataFrame(runs).drop(columns="matrix")
    results[name] = dict(scores.mean(), sd=scores.auc.std(), folds=runs)
    print(name, scores.auc.mean(), flush=True)
best = max(results, key=lambda n: results[n]["auc"])
if results["Logistic"]["auc"] >= results[best]["auc"] - results[best]["sd"] / np.sqrt(
    6
):
    best = "Logistic"
base = tune(best, X, y)
model = CalibratedClassifierCV(base, cv=5, ensemble=False)
oof = cross_val_predict(model, X, y, cv=5, method="predict_proba")[:, 1]
f, r, h = m.roc_curve(y, oof, drop_intermediate=False)
threshold = h[np.argmax(np.where(f <= 0.1, r, -1))]
model.fit(X, y)
p = model.predict_proba(T)[:, 1]
rng = np.random.default_rng(42)
boot = pd.DataFrame(
    [metrics(t[i], p[i], threshold) for i in rng.integers(len(t), size=(500, len(t)))]
).drop(columns="matrix")
report = dict(
    version="wdbc-1.0",
    sha256=digest,
    features=list(features),
    selected=best,
    comparison=results,
    threshold=threshold,
    test=metrics(t, p, threshold),
    intervals=boot.quantile([0.025, 0.975]).T.values.tolist(),
    intervalNames=list(boot),
    calibration=[v.tolist() for v in calibration_curve(t, p, n_bins=5)],
    errors=np.where((p >= threshold) != t)[0].tolist(),
    configuration=str(base),
)
print(best, report["test"])
(root / "evaluation.json").write_text(json.dumps(report, indent=2))
if best == "Logistic":
    fit = model.calibrated_classifiers_[0]
    scaler, lr = fit.estimator.steps[-2][1], fit.estimator.steps[-1][1]
    c = fit.calibrators[0]
    w = -c.a_ * lr.coef_[0] / scaler.scale_
    bias = -c.a_ * lr.intercept_[0] - c.b_
    assert np.allclose(p, 1 / (1 + np.exp(-((T - X.mean(0)) @ w + bias))))
    artifact = dict(
        weights=w.tolist(),
        mean=X.mean(0).tolist(),
        sd=X.std(0).tolist(),
        bias=bias,
        examples=T.tolist(),
        expected=p.tolist(),
        threshold=threshold,
    )
    (root / "model.json").write_text(json.dumps(artifact))
