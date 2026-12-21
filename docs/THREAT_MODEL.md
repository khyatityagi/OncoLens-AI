# Threat model

| Boundary and failure | Existing mitigation | Residual action |
|---|---|---|
| Browser credentials stolen | HTTP-only cookie, expiry and rotation | Strong identity, TLS, stricter CSP and reauthentication |
| Another workspace reads a report | Tenant filter and opaque IDs | Extend isolation tests to all operations and database policies |
| Unexpected input reaches inference | Exact numeric allowlist, batch transaction | Enforce proxy limits, independent data-flow review |
| Modified estimator | JSON and pinned digest | Signed releases, two-person change review |
| High traffic exhausts resources | Per-process throttle and batch cap | Gateway quotas, bounded queues and load tests |
| Report interpreted as care advice | Research wording and visible errors | Formal user comprehension testing and distribution controls |
