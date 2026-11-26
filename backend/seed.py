"""Reset the database and fill it with demo data.

Run:  python seed.py
All demo accounts use the password:  password123   (admin: admin / admin123)
"""

from datetime import datetime, timedelta, timezone

from app.database import Base, SessionLocal, engine
from app.models import DeveloperProfile, Job, Message, Review, User
from app.security import hash_password

PW = hash_password("password123")
NOW = datetime.now(timezone.utc)

DEVS = [
    ("Ayesha Khan", "ayesha", "Full-Stack MERN Developer", "react, node.js, mongodb, express, typescript", 35,
     "I build fast, responsive web apps end-to-end. 4 years shipping production React and Node."),
    ("Bilal Ahmed", "bilal", "Python & FastAPI Backend Engineer", "python, fastapi, postgresql, docker, aws", 40,
     "APIs, data pipelines and cloud deployments. Clean, tested code is my thing."),
    ("Sara Malik", "sara", "Mobile Developer (Flutter)", "flutter, dart, firebase, android, ios", 30,
     "Cross-platform mobile apps with pixel-perfect UI. 20+ apps on the stores."),
    ("Hamza Raza", "hamza", "Next.js & UI Engineer", "nextjs, react, tailwind, figma, typescript", 28,
     "I turn Figma designs into blazing-fast Next.js sites with great SEO."),
    ("Zainab Ali", "zainab", "Machine Learning Engineer", "python, pytorch, scikit-learn, nlp, pandas", 55,
     "ML models from prototype to production: NLP, recommendation and computer vision."),
    ("Usman Tariq", "usman", "DevOps & Cloud Specialist", "docker, kubernetes, aws, terraform, ci/cd", 45,
     "I automate your infrastructure so you can ship daily without fear."),
]

CLIENTS = [
    ("Ali Hassan", "ali", "Startup founder building an e-commerce platform."),
    ("Fatima Noor", "fatima", "Product manager at a fintech company."),
    ("Omar Sheikh", "omar", "Small business owner looking for a website."),
]

# (client, developer, title, budget, status, rating, comment)
JOBS = [
    ("ali", "ayesha", "E-commerce store MVP", 1200, "completed", 5, "Ayesha delivered ahead of schedule. Superb communication!"),
    ("fatima", "ayesha", "Admin dashboard in React", 600, "completed", 4, "Great work, a couple of small revisions needed."),
    ("omar", "hamza", "Business landing page", 250, "completed", 5, "Beautiful site, fast and exactly what I wanted."),
    ("fatima", "bilal", "Payments REST API", 900, "completed", 5, "Rock-solid API with full test coverage."),
    ("ali", "zainab", "Product recommendation model", 1500, "completed", 4, "Smart approach, results improved our CTR."),
    ("omar", "sara", "Restaurant ordering app", 800, "completed", 3, "Good app but took longer than planned."),
    ("ali", "usman", "Set up CI/CD on AWS", 500, "accepted", None, None),
    ("fatima", "hamza", "Marketing site redesign", 400, "pending", None, None),
    ("omar", "bilal", "Inventory backend", 700, "rejected", None, None),
    ("ali", "sara", "Delivery tracking app", 1100, "cancelled", None, None),
]

CHAT = [
    ("client", "Hi! Thanks for accepting. When can you start?"),
    ("developer", "Hey! I can start today. Could you share the requirements doc?"),
    ("client", "Sure, sending it over now."),
    ("developer", "Got it. I'll send the first update by tomorrow evening."),
]


def run():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    db = SessionLocal()

    users: dict[str, User] = {}
    db.add(User(name="DevHive Admin", username="admin", email="admin@devhive.com",
                password_hash=hash_password("admin123"), role="admin", bio="Platform administrator"))

    for name, uname, title, skills, rate, bio in DEVS:
        u = User(name=name, username=uname, email=f"{uname}@devhive.com", password_hash=PW, role="developer", bio=bio)
        u.profile = DeveloperProfile(title=title, skills=skills, hourly_rate=rate,
                                     github_url=f"https://github.com/{uname}", portfolio_url="")
        users[uname] = u
        db.add(u)
    for name, uname, bio in CLIENTS:
        u = User(name=name, username=uname, email=f"{uname}@devhive.com", password_hash=PW, role="client", bio=bio)
        users[uname] = u
        db.add(u)
    db.flush()

    for i, (cl, dev, title, budget, status, rating, comment) in enumerate(JOBS):
        created = NOW - timedelta(days=30 - i * 2)
        job = Job(client_id=users[cl].id, developer_id=users[dev].id, title=title, budget=budget, status=status,
                  description=f"{title}. Looking for a reliable developer to deliver this with clean code and regular updates.",
                  created_at=created, updated_at=created + timedelta(days=1))
        db.add(job)
        db.flush()
        if status in ("accepted", "completed"):
            for j, (who, body) in enumerate(CHAT):
                sender = users[cl] if who == "client" else users[dev]
                db.add(Message(job_id=job.id, sender_id=sender.id, body=body, created_at=created + timedelta(hours=j + 1)))
        if rating:
            db.add(Review(job_id=job.id, rating=rating, comment=comment, created_at=created + timedelta(days=5)))

    db.commit()
    db.close()
    print("Seeded: 1 admin, 6 developers, 3 clients, 10 jobs.")
    print("Login examples ->  client: ali / password123   developer: ayesha / password123   admin: admin / admin123")


if __name__ == "__main__":
    run()
