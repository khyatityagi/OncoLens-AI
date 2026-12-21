# Security boundaries

The local sandbox uses anonymous workspaces, high-entropy opaque secrets stored as hashes, HTTP-only SameSite Strict cookies, separate rotating API credentials, SQL parameterization, content limits and exact public-vector validation. Host allowlisting and browser origin checks complement same-origin requests. The developer console exposes public OpenAPI and loads documentation assets from a CDN. Avoid third-party scripts on a future sensitive origin.

Anyone with network access can create a sandbox. Public-only data and loopback binding are essential. Sign In resumes guest access. There is no verified organization identity, MFA, role separation, centralized revocation, TLS termination or encrypted database configuration. The static application permits inline scripts. The process-local IP limiter is unsuitable for distributed deployments. Activity history covers case creation and deletion only.

For suspected exposure isolate the instance, preserve restricted evidence, revoke affected sessions, identify exported files, involve the responsible security and privacy leads, and record disposition. Use synthetic or public examples in incident reports. Require access review and a clean restore test before resuming. No vulnerability assessment or security certification is claimed.
