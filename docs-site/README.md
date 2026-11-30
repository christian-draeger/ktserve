# ktServe documentation

The docs use a static Next.js export. Build from a checkout of the full repository with Node.js 24, npm, Python 3 and Git. The benchmark dashboard uses the recorded data at the checked-out Git revision.

```sh
cd docs-site
npm ci
npm run dev
```

Open <http://localhost:3000>. For a production export, run `npm run build` in `docs-site`. Set `DOCS_BENCHMARK_CHECKOUT` to the absolute path of a `benchmark-data` checkout to include archived CI runs.

## Kotlin Playground

Open `/docs/playground/` for the Kotlin/JVM editor, the predefined Kotlin/Native examples, or **Live preview**. The in-page preview editor uses the hosted Kotlin compiler for autocomplete and diagnostics. After signing in with Logto, readers can deploy and stop a temporary HTTPS endpoint from that tab.

The Docker image proxies compiler requests and forwards `/oauth2/` and `/api/previews` to `PREVIEW_AUTH_UPSTREAM`. Set this environment variable to the private OAuth2 Proxy address, including its port and with no trailing slash. The preview deployment must register the public docs origin plus `/oauth2/callback` in Logto and use that origin for OAuth2 Proxy's redirect and the controller's CSRF check. Terminate public HTTPS at the ingress and forward the original scheme and host. A static-only host can continue to use the hosted preview through the fallback link.

## Docker

From the repository root, build and run the exported site.

```sh
npm --prefix docs-site ci
npm --prefix docs-site run build
docker build -f docs-site/Dockerfile -t ktserve-docs docs-site
docker run --rm -p 8080:8080 ktserve-docs
```

Open <http://localhost:8080>. The container serves the site on port 8080 with an unprivileged NGINX process.

## GitHub Container Registry

The `ktServe docs image` workflow smoke-tests the container. Docs changes on `main` publish `latest` and `sha-<commit>` for Linux amd64 and arm64. Pushing a docs release tag such as `docs-v0.1.2` publishes that tag and the commit tag. The workflow summary records the image digest.

```sh
docker run --rm -p 8080:8080 ghcr.io/christian-draeger/ktserve-docs:docs-v0.1.2
```

Private packages require a registry login with read access.
