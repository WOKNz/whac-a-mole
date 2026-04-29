# Web API (FastAPI + WebSocket) for Fly.io. Build from repo root.
FROM python:3.13-slim-bookworm
WORKDIR /app
ENV PYTHONUNBUFFERED=1
RUN pip install --no-cache-dir uv
COPY pyproject.toml uv.lock README.md ./
COPY server ./server
RUN uv sync --frozen --no-cache
ENV PATH="/app/.venv/bin:$PATH"
EXPOSE 8080
# Fly sets PORT; default matches EXPOSE
CMD ["sh", "-c", "exec uvicorn server.main:app --host 0.0.0.0 --port ${PORT:-8080}"]
