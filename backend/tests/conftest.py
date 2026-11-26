import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import User
from app.security import hash_password

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def override_get_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield


@pytest.fixture
def client():
    return TestClient(app)


def signup(client, username, role, **extra):
    body = {
        "name": username.title(),
        "username": username,
        "email": f"{username}@test.com",
        "password": "secret123",
        "role": role,
        **extra,
    }
    r = client.post("/auth/signup", json=body)
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def make_admin(client):
    db = TestingSession()
    db.add(User(name="Admin", username="admin", email="admin@test.com", password_hash=hash_password("admin123"), role="admin"))
    db.commit()
    db.close()
    r = client.post("/auth/login", json={"login": "admin", "password": "admin123"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
