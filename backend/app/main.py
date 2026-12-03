from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .database import Base, engine
from .routers import auth, cart, orders, products

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="MotoPeak API",
    version="1.0.0",
    description="Серверная часть интернет-магазина мототехники MotoPeak",
)

app.include_router(auth.router)
app.include_router(products.router)
app.include_router(cart.router)
app.include_router(orders.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


# Корень проекта — там, где лежат HTML-страницы.
# Наружу отдаются только страницы и папки css, js, img: каталог
# backend/ (исходный код и файл базы данных) недоступен по HTTP.
FRONTEND_DIR = Path(__file__).resolve().parents[2]
PUBLIC_DIRS = ("css", "js", "img")
PAGES = (
    "index.html",
    "catalog.html",
    "item.html",
    "cart.html",
    "contacts.html",
    "login.html",
)

for directory in PUBLIC_DIRS:
    app.mount(
        f"/{directory}",
        StaticFiles(directory=FRONTEND_DIR / directory),
        name=directory,
    )


def register_page(url: str, filename: str) -> None:
    @app.get(url, include_in_schema=False)
    def page() -> FileResponse:
        return FileResponse(FRONTEND_DIR / filename)


register_page("/", "index.html")
for page_name in PAGES:
    register_page(f"/{page_name}", page_name)


@app.get("/favicon.ico", include_in_schema=False)
def favicon() -> FileResponse:
    return FileResponse(FRONTEND_DIR / "img" / "favicon" / "favicon.ico")
