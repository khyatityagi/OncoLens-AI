# Data provenance

Wolberg, W., Mangasarian, O., Street, N., & Street, W. (1993). [Breast Cancer Wisconsin (Diagnostic)](https://doi.org/10.24432/C5DW2B). UCI Machine Learning Repository. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Source CSV](https://archive.ics.uci.edu/static/public/17/data.csv). Retain attribution, indicate modifications and link the license when redistributing.

SHA-256 `3487b754ff02c93cdc8a18afafe223961d9cfbfdb932e57483e52581042767d7`.

569 observations, 357 benign and 212 malignant. No missing numeric values or duplicate feature vectors. Source IDs are unique, but repeated individuals cannot be independently excluded. The model drops IDs and encodes M as 1. Measurements summarize segmented cell nuclei from breast mass aspirates. Ten descriptors are repeated for mean, standard error and worst measurements, in that order. The numerical input is downstream of image processing. The app does not perform segmentation.

Seed 42 yielded 455 development rows and 114 test rows. Training summaries and Pearson correlations are in ml/summary.csv and ml/correlation.csv. Outlier counts use absolute deviations above three sample standard deviations. No outlier removal was applied. The source lacks reliable demographic subgroup fields for an equity analysis.

## Other sources screened

[TCIA CBIS-DDSM](https://www.cancerimagingarchive.net/collection/cbis-ddsm/) covers 1,566 subjects and mammography data. Its imaging and annotation workflow cannot supply independent measurements matching this aspirate schema. Genomic studies in [NCI GDC](https://portal.gdc.cancer.gov/) also require a separate target and representation. Neither is imported or authorized here. Before future use, verify individual collection terms, access tier, commercial rights, consent constraints, acquisition bias and label quality. A larger image cohort cannot validate this numeric classifier. A partner cohort using the same feature extraction protocol is the priority.
