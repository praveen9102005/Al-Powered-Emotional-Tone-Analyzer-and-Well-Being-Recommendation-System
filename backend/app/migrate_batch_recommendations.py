"""Run once from backend root: python -m app.migrate_batch_recommendations"""
from sqlalchemy import inspect, text
from .database import Base, engine
from . import models, emotion_db_models, recommendation_db_models, audit_db_models


def main():
    # Creates the new batch summary table without deleting existing data.
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    columns = {column["name"] for column in inspector.get_columns("recommendations")}
    with engine.begin() as connection:
        if "batch_id" not in columns:
            connection.execute(text("ALTER TABLE recommendations ADD COLUMN batch_id INTEGER NULL"))
        if "source_type" not in columns:
            connection.execute(text("ALTER TABLE recommendations ADD COLUMN source_type VARCHAR(20) NOT NULL DEFAULT 'individual'"))
        connection.execute(text("CREATE INDEX IF NOT EXISTS ix_recommendations_batch_id ON recommendations (batch_id)"))
    print("Batch recommendation database migration completed. Existing recommendations were preserved.")


if __name__ == "__main__":
    main()
