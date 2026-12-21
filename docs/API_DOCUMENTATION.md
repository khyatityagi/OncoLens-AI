# API quick start

[Interactive OpenAPI](http://127.0.0.1:8418/docs) · [Schema](http://127.0.0.1:8418/openapi.json). Use API management to generate a key and set ONCO_KEY in the client environment. It expires after one hour or upon rotation. The cookie session expires after eight hours. Delete the workspace to revoke both immediately.

```python
import os, httpx
with httpx.Client(base_url="http://127.0.0.1:8418/api/v1/",
                  headers={"Authorization": "Bearer " + os.environ["ONCO_KEY"]}) as c:
    values = c.get("examples").raise_for_status().json()[3]
    case = c.post("predict", json={"values": values}).raise_for_status().json()
    print(case["label"], case["p"])
```

```js
const base = "http://127.0.0.1:8418/api/v1/"
const headers = {Authorization: "Bearer " + process.env.ONCO_KEY, "Content-Type":"application/json"}
const examples = await (await fetch(base+"examples", {headers})).json()
const body = JSON.stringify(examples.slice(0,2).map(values=>({values})))
const response = await fetch(base+"predict/batch",{method:"POST",headers,body})
console.log(response.status, await response.json())
```

POST predict and explain each persist a case. GET cases lists the latest 500. GET reports/{id} downloads its PDF. DELETE cases/{id} removes it. GET usage lists recent case events. Public routes include GET health, models and models/wdbc-1.0/metrics. POST session issues or resumes a guest cookie. POST key rotates the API key from the cookie session. DELETE session purges that workspace.

Use the feature order in GET models. Each input must exactly match one of the 114 examples. The CSV template uses the same order. Maximum 50 rows, 50,000 request bytes and 180 API requests per minute per IP per process. Expect 401 on expiry, 404 on inaccessible records, 422 on invalid measurements and 429 on rate limits. Avoid automatic retries of writes. API keys have full case access and cannot issue new credentials.
