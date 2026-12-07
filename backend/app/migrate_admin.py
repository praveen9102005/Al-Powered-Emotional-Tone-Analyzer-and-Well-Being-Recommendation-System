"""Add admin/activity columns to an existing users table. Run: python -m app.migrate_admin"""
from sqlalchemy import inspect, text
from .database import engine, Base
from . import models, recommendation_db_models, emotion_db_models, audit_db_models

def main():
    inspector = inspect(engine)
    if "users" in inspector.get_table_names():
        cols = {c["name"] for c in inspector.get_columns("users")}
        with engine.begin() as conn:
            if "is_admin" not in cols:
                default = "FALSE" if engine.dialect.name == "postgresql" else "0"
                conn.execute(text(f"ALTER TABLE users ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT {default}"))
            if "last_seen_at" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN last_seen_at TIMESTAMP NULL"))
    Base.metadata.create_all(bind=engine)
    print("Admin schema migration completed.")
if __name__ == "__main__": main()
