# ktServe documentation

The docs use a static Next.js export. Build from a checkout of the full repository with Node.js 24, npm, Python 3 and Git. The benchmark dashboard uses the recorded data at the checked-out Git revision.

```sh
cd docs-site
npm ci
npm run dev
```

Open <http://localhost:3000>. For a production export, run `npm run build` in `docs-site`. Set `DOCS_BENCHMARK_CHECKOUT` to the absolute path of a `benchmark-data` checkout to include archived CI runs.

## Live Preview

Edit the Kotlin example on the homepage to try autocomplete and compiler diagnostics. Open `/docs/playground/` and sign in with Logto to deploy a temporary HTTPS endpoint.

The Docker image forwards compiler diagnostics and completions to `PREVIEW_COMPILER_UPSTREAM` on the private Docker network. Set `PREVIEW_AUTH_UPSTREAM` to the private OAuth2 Proxy address for `/oauth2/` and `/api/previews`. Both addresses include a port and omit the trailing slash. The preview deployment must register the public docs origin plus `/oauth2/callback` in Logto and use that origin for OAuth2 Proxy's redirect and the controller's CSRF check. Terminate public HTTPS at the ingress and forward the original scheme and host.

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
