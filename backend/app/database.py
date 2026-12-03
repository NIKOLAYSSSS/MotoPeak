import os
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# Файл базы лежит в backend/ независимо от каталога запуска.
# Адрес можно переопределить переменной окружения.
BASE_DIR = Path(__file__).resolve().parents[1]
SQLALCHEMY_DATABASE_URL = os.getenv(
    "MOTOPEAK_DATABASE_URL",
    f"sqlite:///{(BASE_DIR / 'motopeak.db').as_posix()}",
)

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
