FROM node:22-alpine AS build

WORKDIR /workspace
COPY frontend/package.json frontend/package-lock.json ./frontend/
RUN npm --prefix frontend ci

COPY frontend ./frontend
COPY 媒体素材/albums/covers ./媒体素材/albums/covers
COPY 媒体素材/albums/videos/sun-child-mv-1080.mp4 \
    ./媒体素材/albums/videos/sun-child-mv-1080.mp4
COPY 媒体素材/albums/高清图片 ./媒体素材/albums/高清图片

ARG VITE_API_BASE_URL=/
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_ACHOU_CHAT_ENDPOINT=/api/ai/chat

RUN npm --prefix frontend run build

FROM caddy:2-alpine

COPY --from=build /workspace/frontend/dist /srv
COPY frontend/Caddyfile /etc/caddy/Caddyfile
RUN SITE_ADDRESS=:80 caddy validate \
    --config /etc/caddy/Caddyfile \
    --adapter caddyfile

EXPOSE 80 443 443/udp
