# Public demonstration privacy

Never enter personal details. The UI validates numeric inputs locally. API requests are parsed in memory before server validation. Only matching public records are saved. No medical data is sent to an external AI service. Browser cookies identify one workspace on this origin. Do not share browser profiles.

Eight-hour cookie and one-hour API expiry control access. Expired credentials are removed when new credentials are issued. Orphaned cases and events are removed when a new guest workspace is created. This is opportunistic cleanup and data can remain on a dormant server. Settings → Delete workspace immediately removes active database entries. User downloads and backups remain separately managed. Deployment owners must define a deletion schedule, restore controls and retention evidence before any pilot.
