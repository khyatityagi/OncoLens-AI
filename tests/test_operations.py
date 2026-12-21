from concurrent.futures import ThreadPoolExecutor
from fastapi.testclient import TestClient
from backend.main import app, M


def test_rotation_and_session_resume():
    c = TestClient(app)
    url = "/api/v1/"
    workspace = c.post(url + "session").json()
    assert workspace == c.post(url + "session").json()
    first = c.post(url + "key").json()["key"]
    second = c.post(url + "key").json()["key"]
    for key, status in [(first, 401), (second, 200)]:
        assert (
            c.get(url + "cases", headers={"Authorization": "Bearer " + key}).status_code
            == status
        )
    assert c.delete(url + "session").is_success


def test_concurrent_public_batches():
    def task(i):
        with TestClient(app) as client:
            client.post("/api/v1/session").raise_for_status()
            inputs = [{"values": v} for v in M["examples"][i : i + 50]]
            out = (
                client.post("/api/v1/predict/batch", json=inputs)
                .raise_for_status()
                .json()
            )
            assert len(out) == 50
            records = client.get("/api/v1/cases").json()
            assert {r["id"] for r in records} == {r["id"] for r in out}
            client.delete("/api/v1/session").raise_for_status()

    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(task, range(8)))
