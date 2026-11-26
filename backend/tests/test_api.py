from .conftest import make_admin, signup


def hire(client, client_h, dev="alice"):
    r = client.post(
        "/jobs",
        headers=client_h,
        json={"developer_username": dev, "title": "Build a site", "description": "A landing page please", "budget": 200},
    )
    assert r.status_code == 201, r.text
    return r.json()


def test_signup_login_me(client):
    h = signup(client, "alice", "developer", title="Python dev", skills="python, fastapi", hourly_rate=30)
    me = client.get("/auth/me", headers=h).json()
    assert me["role"] == "developer"
    assert me["profile"]["skills"] == ["python", "fastapi"]

    r = client.post("/auth/login", json={"login": "alice@test.com", "password": "secret123"})
    assert r.status_code == 200
    r = client.post("/auth/login", json={"login": "alice", "password": "wrong"})
    assert r.status_code == 401


def test_duplicate_signup_rejected(client):
    signup(client, "alice", "developer")
    r = client.post(
        "/auth/signup",
        json={"name": "Another", "username": "alice", "email": "x@test.com", "password": "secret123", "role": "client"},
    )
    assert r.status_code == 409


def test_cannot_signup_as_admin(client):
    r = client.post(
        "/auth/signup",
        json={"name": "Evil", "username": "evil", "email": "e@test.com", "password": "secret123", "role": "admin"},
    )
    assert r.status_code == 422


def test_only_clients_can_hire(client):
    dev_h = signup(client, "alice", "developer")
    signup(client, "bob", "developer")
    r = client.post(
        "/jobs",
        headers=dev_h,
        json={"developer_username": "bob", "title": "Build a site", "description": "A landing page please", "budget": 200},
    )
    assert r.status_code == 403


def test_full_job_flow_and_rating(client):
    dev_h = signup(client, "alice", "developer", skills="react")
    cl_h = signup(client, "carol", "client")
    job = hire(client, cl_h)
    assert job["status"] == "pending"

    # client cannot accept their own request
    assert client.patch(f"/jobs/{job['id']}/status", headers=cl_h, json={"status": "accepted"}).status_code == 400
    # cannot review before completion
    assert client.post(f"/jobs/{job['id']}/review", headers=cl_h, json={"rating": 5}).status_code == 400

    r = client.patch(f"/jobs/{job['id']}/status", headers=dev_h, json={"status": "accepted"})
    assert r.json()["status"] == "accepted"
    # developer cannot mark complete
    assert client.patch(f"/jobs/{job['id']}/status", headers=dev_h, json={"status": "completed"}).status_code == 400

    r = client.patch(f"/jobs/{job['id']}/status", headers=cl_h, json={"status": "completed"})
    assert r.json()["can_review"] is True

    # developer cannot review
    assert client.post(f"/jobs/{job['id']}/review", headers=dev_h, json={"rating": 5}).status_code == 403
    r = client.post(f"/jobs/{job['id']}/review", headers=cl_h, json={"rating": 4, "comment": "Great"})
    assert r.status_code == 201
    # only once
    assert client.post(f"/jobs/{job['id']}/review", headers=cl_h, json={"rating": 5}).status_code == 409

    profile = client.get("/developers/alice").json()
    assert profile["avg_rating"] == 4
    assert profile["review_count"] == 1
    assert profile["completed_jobs"] == 1
    assert profile["reviews"][0]["comment"] == "Great"


def test_chat_only_for_participants(client):
    dev_h = signup(client, "alice", "developer")
    cl_h = signup(client, "carol", "client")
    other_h = signup(client, "mallory", "client")
    job = hire(client, cl_h)

    assert client.post(f"/jobs/{job['id']}/messages", headers=cl_h, json={"body": "Hi!"}).status_code == 201
    assert client.post(f"/jobs/{job['id']}/messages", headers=dev_h, json={"body": "Hello"}).status_code == 201

    msgs = client.get(f"/jobs/{job['id']}/messages", headers=dev_h).json()
    assert [m["body"] for m in msgs] == ["Hi!", "Hello"]
    newer = client.get(f"/jobs/{job['id']}/messages?after_id={msgs[0]['id']}", headers=dev_h).json()
    assert [m["body"] for m in newer] == ["Hello"]

    assert client.get(f"/jobs/{job['id']}/messages", headers=other_h).status_code == 404
    assert client.post(f"/jobs/{job['id']}/messages", headers=other_h, json={"body": "x"}).status_code == 404
    assert client.get(f"/jobs/{job['id']}", headers=other_h).status_code == 404


def test_search_developers(client):
    signup(client, "alice", "developer", title="Frontend", skills="react, nextjs", hourly_rate=40)
    signup(client, "bob", "developer", title="Backend", skills="python, django", hourly_rate=20)
    assert [d["username"] for d in client.get("/developers?q=python").json()] == ["bob"]
    assert [d["username"] for d in client.get("/developers?q=front").json()] == ["alice"]
    assert len(client.get("/developers").json()) == 2


def test_admin_ban(client):
    admin_h = make_admin(client)
    dev_h = signup(client, "alice", "developer")
    me = client.get("/auth/me", headers=dev_h).json()

    # non-admin cannot access admin
    assert client.get("/admin/users", headers=dev_h).status_code == 403

    r = client.patch(f"/admin/users/{me['id']}/ban", headers=admin_h)
    assert r.json()["is_banned"] is True
    assert client.post("/auth/login", json={"login": "alice", "password": "secret123"}).status_code == 403
    assert client.get("/auth/me", headers=dev_h).status_code == 403
    assert client.get("/developers/alice").status_code == 404

    # unban restores access
    client.patch(f"/admin/users/{me['id']}/ban", headers=admin_h)
    assert client.post("/auth/login", json={"login": "alice", "password": "secret123"}).status_code == 200


def test_website_is_served(client):
    r = client.get("/")
    assert r.status_code == 200 and "DevHive" in r.text
    assert client.get("/login.html").status_code == 200
