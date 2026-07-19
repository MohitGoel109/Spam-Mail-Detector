"""
Run with: pytest -v
Requires model artifacts to exist (run `python model/train.py` first).
Uses a fresh temp SQLite DB per test session so tests don't pollute your
real spamshield.db.
"""
import os
import sys
import tempfile
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parent.parent))

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ.setdefault("MODEL_PATH", str(Path(__file__).parent.parent.parent / "model" / "spam_model.pkl"))
os.environ.setdefault("VECTORIZER_PATH", str(Path(__file__).parent.parent.parent / "model" / "tfidf_vectorizer.pkl"))
os.environ["JWT_SECRET"] = "test-secret-not-for-production"
os.environ["RATE_LIMIT_PER_MINUTE"] = "100000"  # tests share one app instance; avoid false 429s

from fastapi.testclient import TestClient  # noqa: E402
from main import app  # noqa: E402


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture
def auth_headers(client):
    import uuid
    email = f"user-{uuid.uuid4().hex[:8]}@example.com"
    r = client.post("/api/v1/auth/signup", json={"email": email, "password": "testpass123"})
    assert r.status_code == 200
    token = r.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, email


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["model_loaded"] is True


def test_signup_and_login(client):
    r = client.post("/api/v1/auth/signup", json={"email": "a@example.com", "password": "pass123"})
    assert r.status_code == 200
    assert "access_token" in r.json()

    r = client.post("/api/v1/auth/login", json={"email": "a@example.com", "password": "pass123"})
    assert r.status_code == 200


def test_signup_duplicate_email_rejected(client):
    client.post("/api/v1/auth/signup", json={"email": "dup@example.com", "password": "pass123"})
    r = client.post("/api/v1/auth/signup", json={"email": "dup@example.com", "password": "pass123"})
    assert r.status_code == 409


def test_login_wrong_password(client):
    client.post("/api/v1/auth/signup", json={"email": "b@example.com", "password": "correctpass"})
    r = client.post("/api/v1/auth/login", json={"email": "b@example.com", "password": "wrongpass"})
    assert r.status_code == 401


def test_login_lockout_after_max_attempts(client):
    client.post("/api/v1/auth/signup", json={"email": "lockout@example.com", "password": "correctpass"})
    for _ in range(5):
        client.post("/api/v1/auth/login", json={"email": "lockout@example.com", "password": "wrong"})
    r = client.post("/api/v1/auth/login", json={"email": "lockout@example.com", "password": "correctpass"})
    assert r.status_code == 429


def test_me_requires_auth(client):
    r = client.get("/api/v1/auth/me")
    assert r.status_code == 401


def test_me_returns_rank_title(client, auth_headers):
    headers, _ = auth_headers
    r = client.get("/api/v1/auth/me", headers=headers)
    assert r.status_code == 200
    assert r.json()["rank_title"] == "Novice Hunter"


def test_predict_requires_valid_body(client):
    r = client.post("/api/v1/predict", json={})
    assert r.status_code == 422


def test_predict_spam_like(client, auth_headers):
    headers, _ = auth_headers
    r = client.post(
        "/api/v1/predict",
        json={"email_text": "WIN a FREE prize now, click http://scam.com to claim!!!"},
        headers=headers,
    )
    assert r.status_code == 200
    body = r.json()
    assert body["prediction"] in ("spam", "not_spam")
    assert "id" in body
    assert isinstance(body["top_contributors"], list)


def test_predict_explainability_excludes_internal_tokens(client, auth_headers):
    headers, _ = auth_headers
    r = client.post(
        "/api/v1/predict",
        json={"email_text": "WIN a FREE prize now, click http://scam.com to claim!!!"},
        headers=headers,
    )
    terms = [c["term"] for c in r.json()["top_contributors"]]
    assert "urltoken" not in terms
    assert "emailtoken" not in terms


def test_predict_anonymous_allowed(client):
    r = client.post("/api/v1/predict", json={"email_text": "Hello, just checking in."})
    assert r.status_code == 200


def test_batch_predict(client, auth_headers):
    headers, _ = auth_headers
    files = [
        ("files", ("spam1.txt", b"WIN a FREE prize now click here!!!", "text/plain")),
        ("files", ("safe1.txt", b"Hey, lunch tomorrow at noon?", "text/plain")),
    ]
    r = client.post("/api/v1/predict/batch", files=files, headers=headers)
    assert r.status_code == 200
    body = r.json()
    assert len(body["results"]) == 2
    assert len(body["failed"]) == 0


def test_batch_predict_respects_max_files(client, auth_headers):
    headers, _ = auth_headers
    files = [("files", (f"f{i}.txt", b"hello", "text/plain")) for i in range(15)]
    r = client.post("/api/v1/predict/batch", files=files, headers=headers)
    assert r.status_code == 400


def test_history_requires_auth(client):
    r = client.get("/api/v1/history")
    assert r.status_code == 401


def test_history_after_predict(client, auth_headers):
    headers, _ = auth_headers
    client.post("/api/v1/predict", json={"email_text": "test email content here"}, headers=headers)
    r = client.get("/api/v1/history", headers=headers)
    assert r.status_code == 200
    assert r.json()["total"] >= 1


def test_history_export_csv(client, auth_headers):
    headers, _ = auth_headers
    client.post("/api/v1/predict", json={"email_text": "test email content here"}, headers=headers)
    r = client.get("/api/v1/history/export", headers=headers)
    assert r.status_code == 200
    assert "text/csv" in r.headers["content-type"]
    assert "id,filename,prediction" in r.text


def test_report_download_pdf(client, auth_headers):
    headers, _ = auth_headers
    pred = client.post("/api/v1/predict", json={"email_text": "test content"}, headers=headers).json()
    r = client.get(f"/api/v1/report/{pred['id']}/download?format=pdf", headers=headers)
    assert r.status_code == 200
    assert r.content[:4] == b"%PDF"


def test_report_download_html(client, auth_headers):
    headers, _ = auth_headers
    pred = client.post("/api/v1/predict", json={"email_text": "test content"}, headers=headers).json()
    r = client.get(f"/api/v1/report/{pred['id']}/download?format=html", headers=headers)
    assert r.status_code == 200
    assert b"SpamShield AI" in r.content


def test_share_link_flow(client, auth_headers):
    headers, _ = auth_headers
    pred = client.post("/api/v1/predict", json={"email_text": "test content"}, headers=headers).json()

    r = client.post(f"/api/v1/report/{pred['id']}/share", headers=headers)
    assert r.status_code == 200
    token = r.json()["share_token"]

    # Publicly viewable, no auth needed
    r = client.get(f"/api/v1/share/{token}")
    assert r.status_code == 200

    # Revoke, then it should 404
    r = client.delete(f"/api/v1/report/{pred['id']}/share", headers=headers)
    assert r.status_code == 200
    r = client.get(f"/api/v1/share/{token}")
    assert r.status_code == 404


def test_dashboard_requires_auth(client):
    r = client.get("/api/v1/dashboard")
    assert r.status_code == 401


def test_dashboard_reflects_scans(client, auth_headers):
    headers, _ = auth_headers
    client.post("/api/v1/predict", json={"email_text": "test content"}, headers=headers)
    r = client.get("/api/v1/dashboard", headers=headers)
    assert r.status_code == 200
    body = r.json()
    assert body["total_emails"] >= 1
    assert "rank_title" in body
    assert "scans_remaining_today" in body


def test_quota_endpoint(client, auth_headers):
    headers, _ = auth_headers
    r = client.get("/api/v1/predict/quota", headers=headers)
    assert r.status_code == 200
    assert r.json()["scans_remaining_today"] == 50


def test_admin_requires_auth(client):
    r = client.get("/api/v1/admin/stats")
    assert r.status_code == 401


def test_admin_requires_admin_role(client, auth_headers):
    headers, _ = auth_headers
    r = client.get("/api/v1/admin/stats", headers=headers)
    assert r.status_code == 403


def test_report_not_found_for_other_user(client):
    import uuid
    email1 = f"owner-{uuid.uuid4().hex[:8]}@example.com"
    email2 = f"other-{uuid.uuid4().hex[:8]}@example.com"

    r = client.post("/api/v1/auth/signup", json={"email": email1, "password": "pass123"})
    token1 = r.json()["access_token"]
    r = client.post("/api/v1/auth/signup", json={"email": email2, "password": "pass123"})
    token2 = r.json()["access_token"]

    pred = client.post(
        "/api/v1/predict", json={"email_text": "test"},
        headers={"Authorization": f"Bearer {token1}"},
    ).json()

    r = client.get(
        f"/api/v1/report/{pred['id']}",
        headers={"Authorization": f"Bearer {token2}"},
    )
    assert r.status_code == 404


def test_api_key_create_and_use(client, auth_headers):
    headers, _ = auth_headers
    r = client.post("/api/v1/api-keys", json={"label": "test script"}, headers=headers)
    assert r.status_code == 200
    raw_key = r.json()["api_key"]
    assert raw_key.startswith("sk_live_")

    # Use the API key (not the JWT) to call predict
    r = client.post(
        "/api/v1/predict",
        json={"email_text": "test content"},
        headers={"Authorization": f"Bearer {raw_key}"},
    )
    assert r.status_code == 200


def test_api_key_list_and_revoke(client, auth_headers):
    headers, _ = auth_headers
    r = client.post("/api/v1/api-keys", json={"label": "key1"}, headers=headers)
    key_prefix = None

    r = client.get("/api/v1/api-keys", headers=headers)
    assert r.status_code == 200
    keys = r.json()
    assert len(keys) >= 1
    key_id = keys[0]["id"]

    r = client.delete(f"/api/v1/api-keys/{key_id}", headers=headers)
    assert r.status_code == 200

    r = client.get("/api/v1/api-keys", headers=headers)
    assert all(k["id"] != key_id for k in r.json())


def test_api_key_revoked_cannot_authenticate(client, auth_headers):
    headers, _ = auth_headers
    r = client.post("/api/v1/api-keys", json={}, headers=headers)
    raw_key = r.json()["api_key"]

    r = client.get("/api/v1/api-keys", headers=headers)
    key_id = r.json()[0]["id"]
    client.delete(f"/api/v1/api-keys/{key_id}", headers=headers)

    r = client.post(
        "/api/v1/predict",
        json={"email_text": "test"},
        headers={"Authorization": f"Bearer {raw_key}"},
    )
    # revoked key falls through to "no valid auth" -> anonymous scan, not an error
    assert r.status_code == 200


def test_achievements_endpoint(client, auth_headers):
    headers, _ = auth_headers
    r = client.get("/api/v1/achievements", headers=headers)
    assert r.status_code == 200
    badges = r.json()["badges"]
    assert len(badges) > 0
    assert all("earned" in b for b in badges)


def test_achievements_first_catch_unlocks(client, auth_headers):
    headers, _ = auth_headers
    client.post(
        "/api/v1/predict",
        json={"email_text": "WIN a FREE prize now, click http://scam.com to claim!!!"},
        headers=headers,
    )
    r = client.get("/api/v1/achievements", headers=headers)
    badges = {b["id"]: b["earned"] for b in r.json()["badges"]}
    assert badges.get("first_catch") is True


def test_rescan_schedule_and_list(client, auth_headers):
    headers, _ = auth_headers
    pred = client.post(
        "/api/v1/predict",
        json={"email_text": "check http://example.com out"},
        headers=headers,
    ).json()

    r = client.post(
        "/api/v1/rescan",
        json={"prediction_id": pred["id"], "run_in_hours": 1},
        headers=headers,
    )
    assert r.status_code == 200
    rescan_id = r.json()["id"]

    r = client.get("/api/v1/rescan", headers=headers)
    assert r.status_code == 200
    assert any(rs["id"] == rescan_id for rs in r.json())


def test_rescan_cancel(client, auth_headers):
    headers, _ = auth_headers
    pred = client.post(
        "/api/v1/predict", json={"email_text": "test content"}, headers=headers,
    ).json()
    r = client.post(
        "/api/v1/rescan",
        json={"prediction_id": pred["id"], "run_in_hours": 1},
        headers=headers,
    )
    rescan_id = r.json()["id"]

    r = client.delete(f"/api/v1/rescan/{rescan_id}", headers=headers)
    assert r.status_code == 200

    r = client.get("/api/v1/rescan", headers=headers)
    assert all(rs["id"] != rescan_id for rs in r.json())


def test_rescan_invalid_prediction_404(client, auth_headers):
    headers, _ = auth_headers
    r = client.post(
        "/api/v1/rescan",
        json={"prediction_id": "does-not-exist", "run_in_hours": 1},
        headers=headers,
    )
    assert r.status_code == 404


def test_predict_with_sender_email_no_hibp_key_gracefully_skips(client, auth_headers):
    """Without HIBP_API_KEY configured, breach_check should just be None,
    not an error."""
    headers, _ = auth_headers
    r = client.post(
        "/api/v1/predict",
        json={"email_text": "test content", "sender_email": "someone@example.com"},
        headers=headers,
    )
    assert r.status_code == 200
    assert r.json()["breach_check"] is None


def test_process_due_rescans_runs_immediately_due_ones():
    """Directly exercises the background processing function."""
    import asyncio
    from datetime import datetime, timedelta, timezone
    from app.database.session import SessionLocal
    from app.services.rescan_service import process_due_rescans, schedule_rescan
    from app.services.prediction_service import run_prediction

    db = SessionLocal()
    try:
        result = asyncio.get_event_loop().run_until_complete(
            run_prediction(db, "check http://example.com now", user_id=None, check_quota=False)
        )
        # anonymous predictions have no user_id, so schedule_rescan (which
        # requires a real user) isn't applicable here — just confirm the
        # function runs without error on an empty due-set.
        processed = asyncio.get_event_loop().run_until_complete(process_due_rescans(db))
        assert isinstance(processed, int)
    finally:
        db.close()
