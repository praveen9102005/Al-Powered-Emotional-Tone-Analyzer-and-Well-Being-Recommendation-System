"""Create a separate EmotiSense administrator account. Run: python -m app.create_admin"""
from .database import Base, engine, SessionLocal
from . import models, recommendation_db_models, emotion_db_models, audit_db_models
from .security import hash_password

def main():
    Base.metadata.create_all(bind=engine)
    name = input("Admin display name: ").strip()
    email = input("Admin email: ").strip().lower()
    password = input("Admin password (minimum 12 characters): ")
    confirm_password = input("Confirm password: ")
    if len(name) < 2 or "@" not in email or len(password) < 6 or password != confirm_password:
        raise SystemExit("Invalid details. Use a valid email, name, matching passwords, and at least 12 characters.")
    db = SessionLocal()
    try:
        existing = db.query(models.User).filter(models.User.email == email).first()
        if existing:
            raise SystemExit("That email already exists. This script will not promote an existing user automatically.")
        admin = models.User(name=name, email=email, password_hash=hash_password(password), is_admin=True)
        db.add(admin); db.commit()
        print(f"Admin account created: {email}")
    finally:
        db.close()
if __name__ == "__main__": main()
