# WDBC 1.0 evaluation

Two repetitions of three stratified outer folds on 455 development samples, three inner folds and two Optuna grid settings per family. The table shows mean fold scores at threshold 0.5. Batch latency covers a complete validation fold on the training host. Size is the serialized development estimator in KiB. AP summarizes the precision-recall curve.

| Family | Train AUC | Outer AUC | SD | AP | Recall | Specificity | Precision | NPV | F1 | MCC | Balanced accuracy | Brier | Batch ms | KiB |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|Stacking|0.9999|0.9952|0.0041|0.9942|0.9589|0.9807|0.9676|0.9758|0.9630|0.9415|0.9698|0.0175|3.9516|146.1|
|Voting|1.0000|0.9949|0.0043|0.9939|0.9677|0.9842|0.9734|0.9808|0.9704|0.9530|0.9759|0.0177|3.4347|144.6|
|Logistic|0.9968|0.9947|0.0049|0.9937|0.9530|0.9947|0.9909|0.9727|0.9714|0.9556|0.9738|0.0211|0.8302|2.9|
|SVM|0.9990|0.9933|0.0039|0.9914|0.9530|0.9754|0.9587|0.9721|0.9558|0.9296|0.9642|0.0259|1.3623|21.0|
|LightGBM|1.0000|0.9926|0.0063|0.9907|0.9501|0.9772|0.9617|0.9704|0.9557|0.9297|0.9636|0.0287|1.8504|109.5|
|CatBoost|1.0000|0.9924|0.0053|0.9899|0.9354|0.9754|0.9577|0.9621|0.9463|0.9153|0.9554|0.0285|1.4256|29.9|
|ExtraTrees|1.0000|0.9916|0.0047|0.9885|0.9323|0.9754|0.9574|0.9606|0.9446|0.9129|0.9539|0.0302|6.7456|659.6|
|XGBoost|1.0000|0.9908|0.0056|0.9883|0.9324|0.9719|0.9521|0.9606|0.9417|0.9085|0.9522|0.0344|1.3864|54.7|
|Forest|0.9997|0.9899|0.0059|0.9867|0.9440|0.9684|0.9469|0.9668|0.9454|0.9131|0.9562|0.0305|6.8684|131.5|
|MLP|1.0000|0.9898|0.0070|0.9842|0.9530|0.9789|0.9650|0.9724|0.9585|0.9346|0.9660|0.0294|0.6613|20.7|
|Gradient|0.9992|0.9895|0.0064|0.9863|0.9294|0.9614|0.9356|0.9584|0.9320|0.8924|0.9454|0.0338|1.1618|58.2|

Stacking led on average. Logistic regression fell within one estimated standard error of that score and was selected for interpretability. Fold scores are correlated, so the rule is a selection heuristic, not a significance test. The training-to-validation gap is a diagnostic for overfitting. Full matrices and scores are in [evaluation.json](../ml/evaluation.json).

## Untouched test at initial release

Five-fold out-of-fold development probabilities selected the most sensitive operating point with development specificity at least 90%. This exploratory criterion has no clinical endorsement. The final decision threshold is 0.17639326. Test confusion counts are 41 true positives, 68 true negatives, 4 false positives and 1 false negative.

| Metric | Point | 95% bootstrap interval |
|---|---:|---:|
|auc|0.99603|0.98628 – 1.00000|
|ap|0.99427|0.97956 – 1.00000|
|sensitivity|0.97619|0.91993 – 1.00000|
|specificity|0.94444|0.88889 – 0.98685|
|ppv|0.91111|0.82804 – 0.97918|
|npv|0.98551|0.95273 – 1.00000|
|f1|0.94253|0.88621 – 0.98550|
|balanced|0.96032|0.92082 – 0.98976|
|mcc|0.90855|0.82687 – 0.97941|
|brier|0.02196|0.00725 – 0.04299|

These 500 paired bootstrap resamples describe test-sample variability conditional on a fixed model. They exclude model-selection variability and population shifts.

## Misclassifications

| Public sample | Malignant score | Error | Largest absolute log-odds contribution |
|---|---:|---|---|
|5|0.5016|False positive|texture3 (+3.362)|
|17|0.0760|False negative|texture3 (-1.080)|
|19|0.2378|False positive|symmetry3 (+1.855)|
|86|0.2505|False positive|texture3 (+2.763)|
|108|0.2175|False positive|texture3 (+1.555)|

Review these errors before proposing any new threshold. Feature contributions do not identify why a source label differs from the prediction. Collect an independent cohort before reevaluating any changes.

## Calibration

Five equal-width score bins. Small bins are unstable.

| Mean model probability | Observed malignant fraction | Count |
|---:|---:|---:|
|0.0166|0.0145|69|
|0.2576|0.2500|4|
|0.5166|0.6667|3|
|0.7342|1.0000|2|
|0.9755|1.0000|36|
