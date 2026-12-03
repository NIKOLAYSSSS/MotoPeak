FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Сначала зависимости: этот слой кэшируется, пока requirements.txt не меняется
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

# Затем весь проект (лишнее исключено в .dockerignore)
COPY . .

WORKDIR /app/backend
EXPOSE 8000

# Заполнить базу (каталог и тестовый пользователь), затем запустить сервер.
# Порт берётся из переменной PORT, по умолчанию 8000.
CMD ["sh", "-c", "python -m app.seed && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
