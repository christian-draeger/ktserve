FROM quay.io/nginx/nginx-unprivileged:stable-alpine@sha256:637c35e46af7bc0dd3d3bcf7162e004e13ab3b370fde7cd416e2ac410b5a985a
LABEL org.opencontainers.image.title="ktServe documentation" \
      org.opencontainers.image.description="ktServe guides, API examples and benchmark dashboard" \
      org.opencontainers.image.licenses="Apache-2.0"

COPY . /usr/share/nginx/html/

HEALTHCHECK --interval=30s --timeout=3s \
    CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
