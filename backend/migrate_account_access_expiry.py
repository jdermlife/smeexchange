"""Remove the retired account access expiry field."""

from sqlalchemy import text

from app.database import engine


DROP_STATEMENTS = [
    "ALTER TABLE users DROP COLUMN IF EXISTS account_access_expires_at",
]


def run_migration() -> None:
    with engine.begin() as connection:
        for statement in DROP_STATEMENTS:
            connection.execute(text(statement))


if __name__ == "__main__":
    run_migration()
    print("Account access expiry removal completed.")
