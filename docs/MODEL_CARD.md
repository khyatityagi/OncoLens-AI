# WDBC 1.0

**Purpose.** Reproduce a historical research classification on public records. Inputs are exactly 30 finite measurements matching one of 114 allowlisted vectors. No support for clinical decisions, prospective risk, images, other cancer types or private samples.

**Fit.** A variance filter and standardization precede L2 logistic regression with C=1. Five-fold sigmoid calibration with refitting on development data produces the final score. All 30 inputs survived. The exported weights absorb standardization and calibration. The API calculates the sigmoid of baseline plus the sum of each weight times its mean-centered feature. This provides exact interventional linear Shapley contributions in log odds. Correlated measurements can share information. The waterfall shows model behavior, without causal interpretation.

**Operation.** Malignant scores at or above 0.1763932586 map to the malignant pattern. This exploratory threshold reflects a development-set tradeoff. No individual predictive interval is estimated. Unknown samples are rejected rather than extrapolated. The reference vector and weights are in ml/model.json. Every exported probability is checked by tests. The application checks a pinned digest at startup. The digest detects mismatched files but is not a signed attestation.

**Lifecycle.** Freeze this release. Require independent data, an updated evaluation, version change, technical and clinical review, and an explicit release decision before expanding scope. Archive inputs, configuration, package versions, artifacts and approvals. Suspend on parity failures, unexplained drift or scope changes. See [evaluation](MODEL_EVALUATION.md) and [validation plan](CLINICAL_VALIDATION_PLAN.md).
