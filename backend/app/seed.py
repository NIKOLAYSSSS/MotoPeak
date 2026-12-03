"""Наполняет БД товарами каталога MotoPeak и создаёт тестового пользователя.

Запуск из папки backend/: python -m app.seed
Скрипт безопасно запускать повторно: существующие записи не дублируются.
"""
import os

from .database import Base, SessionLocal, engine
from .models import Product, User
from .security import hash_password

# Тестовая учётная запись для проверки приложения (можно переопределить
# переменными окружения).
DEMO_EMAIL = os.getenv("DEMO_USER_EMAIL", "demo@motopeak.ru").lower()
DEMO_PASSWORD = os.getenv("DEMO_USER_PASSWORD") or "demo-2026"

PRODUCTS = [
    {"name": "Alpha RX 50", "slug": "alpha-rx50", "category": "M",
     "engine_volume": 50, "price": 65000, "stock": 10,
     "image_url": "img/alpha-rx50.jpg",
     "description": "Лёгкий мопед для города."},
    {"name": "Stels Flex 50", "slug": "stels-flex50", "category": "M",
     "engine_volume": 49.7, "price": 58000, "stock": 12,
     "image_url": "img/stels-flex50.jpg",
     "description": "Скутер для ежедневных поездок."},
    {"name": "Honda CB125F", "slug": "honda-cb125f", "category": "A1",
     "engine_volume": 124, "price": 250000, "stock": 5,
     "image_url": "img/honda-cb125f.jpg",
     "description": "Классический дорожный мотоцикл."},
    {"name": "Yamaha YZF-R125", "slug": "yamaha-yzf-r125", "category": "A1",
     "engine_volume": 125, "price": 450000, "stock": 3,
     "image_url": "img/yamaha-yzf-r125.jpg",
     "description": "Спортивный мотоцикл для начинающих."},
    {"name": "Regulmoto Sport 003", "slug": "regulmoto-sport003", "category": "A1",
     "engine_volume": 125, "price": 110000, "stock": 8,
     "image_url": "img/regulmoto-sport003.jpg",
     "description": "Доступный спортбайк."},
    {"name": "Bajaj Pulsar NS200", "slug": "bajaj-pulsar-ns200", "category": "A",
     "engine_volume": 199, "price": 230000, "stock": 6,
     "image_url": "img/bajaj-pulsar-ns200.jpg",
     "description": "Городской нейкед."},
    {"name": "Motoland XR250", "slug": "motoland-xr250", "category": "A",
     "engine_volume": 250, "price": 190000, "stock": 7,
     "image_url": "img/motoland-xr250.jpg",
     "description": "Эндуро для города и бездорожья."},
    {"name": "KTM Duke 200", "slug": "ktm-duke200", "category": "A",
     "engine_volume": 200, "price": 310000, "stock": 4,
     "image_url": "img/ktm-duke200.jpg",
     "description": "Спортивный нейкед."},
    {"name": "BMW G 310 R", "slug": "bmw-g310r", "category": "A",
     "engine_volume": 313, "price": 580000, "stock": 3,
     "image_url": "img/bmw-g310r.jpg",
     "description": "Премиальный дорожный мотоцикл."},
    {"name": "Kawasaki Ninja 400", "slug": "kawasaki-ninja400", "category": "A",
     "engine_volume": 399, "price": 550000, "stock": 3,
     "image_url": "img/kawasaki-ninja400.jpg",
     "description": "Спортбайк среднего класса."},
    {"name": "Honda Rebel 500", "slug": "honda-rebel500", "category": "A",
     "engine_volume": 471, "price": 650000, "stock": 2,
     "image_url": "img/honda-rebel500.jpg",
     "description": "Круизер для города."},
    {"name": "CFMOTO 650NK", "slug": "cfmoto-650nk", "category": "A",
     "engine_volume": 649, "price": 480000, "stock": 4,
     "image_url": "img/cfmoto-650nk.jpg",
     "description": "Городской нейкед среднего класса."},
    {"name": "Yamaha MT-07", "slug": "yamaha-mt07", "category": "A",
     "engine_volume": 689, "price": 800000, "stock": 2,
     "image_url": "img/yamaha-mt07.jpg",
     "description": "Популярный городской нейкед."},
    {"name": "Suzuki GSX-R600", "slug": "suzuki-gsxr600", "category": "A",
     "engine_volume": 599, "price": 950000, "stock": 1,
     "image_url": "img/suzuki-gsxr600.jpg",
     "description": "Спортбайк для трека и города."},
    {"name": "Indian Scout Bobber", "slug": "indian-scout", "category": "A",
     "engine_volume": 1133, "price": 1500000, "stock": 1,
     "image_url": "img/indian-scout.jpg",
     "description": "Круизер в стиле bobber."},
]


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = {slug for (slug,) in db.query(Product.slug).all()}
        added = 0
        for data in PRODUCTS:
            if data["slug"] in existing:
                continue
            db.add(Product(**data))
            added += 1
        if not db.query(User).filter(User.email == DEMO_EMAIL).first():
            db.add(User(
                email=DEMO_EMAIL,
                hashed_password=hash_password(DEMO_PASSWORD),
                full_name="Тестовый пользователь",
            ))
            print(f"Создан тестовый пользователь {DEMO_EMAIL}.")
        db.commit()
        print(f"Добавлено товаров: {added}. Всего в каталоге: {len(PRODUCTS)}.")
    finally:
        db.close()


if __name__ == "__main__":
    main()