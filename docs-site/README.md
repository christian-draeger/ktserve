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

## Browser terminal

Open the Terminal tab on the homepage and click **Run in browser**. **Serve folder** runs the ktServe ARM64 CLI in a Debian guest and serves `public/health.json`. **Kotlin route** and **Kotlin app** load a Java 21 runtime and the Kotlin/JVM compiler on demand, then compile and run the displayed source in the guest. The browser launcher supports `ktserve run -` and `ktserve run --source -` and forwards other commands to the native CLI.

The client pane requests the running server with guest curl and accepts shell input. Stopping the demo or switching examples ends the guest. The guest has no external network or persistent disk.

The site build copies the pinned SDK kernel from npm and checks SHA-256 for the [Debian image](https://github.com/pithings/unkernel/releases/tag/v0.3.0-261130-3ef745b) and [ARM64 CLI](https://github.com/christian-draeger/ktserve/releases/tag/cli-preview-0.1.7). The static export serves the runtime assets and upstream license notices under `/browser-terminal/`.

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
