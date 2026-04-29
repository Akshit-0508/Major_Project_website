from collections.abc import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.config.settings import settings

engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    future=True,
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, class_=Session)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_db_connection() -> bool:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return True


def ensure_user_auth_schema() -> None:
    """Apply lightweight compatibility updates for Google OAuth auth on existing databases."""
    with engine.begin() as connection:
        users_table = connection.execute(text("SELECT to_regclass('public.users')")).scalar()
        if users_table is None:
            return

        connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS picture VARCHAR(500)"))
        connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS age INTEGER"))
        connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS gender VARCHAR(50)"))
        connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS marital_status VARCHAR(50)"))
        connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS city_of_residence VARCHAR(255)"))
        connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS travel_preferences TEXT"))
        connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS visited_locations TEXT"))
        connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS otp_code VARCHAR(6)"))
        connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMP WITH TIME ZONE"))
        connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE"))
        connection.execute(text("ALTER TABLE users ALTER COLUMN name DROP NOT NULL"))
        connection.execute(text("ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL"))
