FROM python:3.12-slim AS api

RUN apt-get update \
    && apt-get upgrade -y \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend backend
RUN useradd -u 10001 worker && mkdir -p backend/uploads && chown worker backend/uploads
USER worker
CMD ["uvicorn","backend.app.main:app","--host","0.0.0.0"]

FROM node:22-alpine AS build
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend .
ARG PORTAL
RUN PORTAL=$PORTAL npm run build && cp -r dist/$PORTAL /site

FROM nginx:alpine AS portal
COPY --from=build /site /usr/share/nginx/html
COPY infra/portal.conf /etc/nginx/conf.d/default.conf