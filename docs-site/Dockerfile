FROM ghcr.io/nginx/nginx-unprivileged:1.30.8-alpine@sha256:00dd7b9d89a7683b2681184cbaa9535aa98d93d3a138ddd9ad323a16f000e35c
LABEL org.opencontainers.image.title="ktServe documentation" \
      org.opencontainers.image.description="ktServe guides, API examples and benchmark dashboard" \
      org.opencontainers.image.licenses="Apache-2.0"

ENV PREVIEW_AUTH_UPSTREAM=http://127.0.0.1:4180 \
    PREVIEW_COMPILER_UPSTREAM=http://127.0.0.1:8081 \
    NGINX_ENVSUBST_FILTER=^(PREVIEW_AUTH_UPSTREAM|PREVIEW_COMPILER_UPSTREAM)$

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY out/ /usr/share/nginx/html/

HEALTHCHECK --interval=30s --timeout=3s \
    CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
