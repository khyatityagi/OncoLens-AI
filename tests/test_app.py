from fastapi.testclient import TestClient
from backend.main import app, M, R, infer, Sample
from math import isclose

a, b = TestClient(app), TestClient(app)
url = "/api/v1/"


def test_parity():
    for x, p in zip(M["examples"], M["expected"], strict=True):
        result = infer(Sample(values=x))
        assert isclose(result["p"], p, abs_tol=1e-12)
        assert result["label"] == ("Malignant" if p >= R["threshold"] else "Benign")


def test_isolation():
    assert a.get(url + "cases").status_code == 401
    for client in (a, b):
        assert client.post(url + "session").is_success
    data = {"values": M["examples"][0]}
    for invalid in ({"values": [1] * 30}, {"values": []}, {**data, "name": "no"}):
        assert a.post(url + "predict/batch", json=[data, invalid]).status_code == 422
    assert a.get(url + "cases").json() == []
    key = a.post(url + "key").json()["key"]
    headers = {"Authorization": "Bearer " + key}
    r = TestClient(app).post(url + "predict", headers=headers, json=data).json()
    path = url + "reports/" + r["id"]
    assert a.get(path).content.startswith(b"%PDF")
    assert b.get(path).status_code == 404
    assert b.delete(url + "cases/" + r["id"]).status_code == 404
    assert b.get(url + "cases").json() == []
    assert (
        a.post(
            url + "predict", headers={"Origin": "https://example.org"}, json=data
        ).status_code
        == 403
    )
    assert a.post(url + "predict/batch", json=[data] * 3).is_success
    assert len(a.get(url + "cases").json()) == 4
    assert a.delete(url + "session").is_success
    assert a.get(path, headers=headers).status_code == 401
