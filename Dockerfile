# Small image for Google Cloud Run. No secrets are baked in.
FROM node:20-alpine AS ui
WORKDIR /srv
COPY package*.json ./
RUN npm ci
COPY src ./src
COPY index.html tsconfig.json vite.config.ts ./
RUN npm run build
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PORT=8080
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
COPY --from=ui /srv/dist ./dist
RUN useradd --create-home appuser
USER appuser
CMD exec gunicorn --bind "0.0.0.0:${PORT}" --workers 1 --threads 8 --timeout 60 "app.main:create_app()"
