from getpass import getpass

from backend.app.core.database import SessionLocal
from backend.app.core.security import hash_password
from backend.app.models.user import User


accounts = [
    ("Demo Insurance Officer", "officer@example.com", "OFFICER"),
    ("Demo Administrator", "admin@example.com", "ADMIN")
]

with SessionLocal() as db:

    for name, email, role in accounts:

        existing = db.query(User).filter(
            User.email == email
        ).first()

        if existing:
            print(f"{email}: already exists")
            continue

        password = getpass(f"Password for {email}: ")

        if len(password) < 8:
            raise ValueError("Use at least 8 characters")

        db.add(User(
            full_name=name,
            email=email,
            password_hash=hash_password(password),
            role=role,
            is_active=True
        ))

    db.commit()

print("Demo staff accounts initialized")
