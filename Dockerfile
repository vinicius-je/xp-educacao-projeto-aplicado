FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

# Baixa os modelos do RapidOCR no build: o container não depende de internet no primeiro request
RUN python -c "from rapidocr import RapidOCR; RapidOCR(params={'Global.log_level': 'error'})"

RUN useradd --create-home --uid 1000 app \
    && mkdir -p /app/storage/notas \
    && chown -R app:app /app/storage

COPY src/ ./src/

USER app

EXPOSE 8000

CMD ["uvicorn", "api:app", "--app-dir", "src", "--host", "0.0.0.0", "--port", "8000"]
