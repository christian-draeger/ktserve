(() => {
  const pages = {
    "/docs.html": "/docs/",
    "/extensions.html": "/docs/extensions/",
    "/architecture.html": "/docs/architecture/",
  };
  const docsAnchors = {
    standalone: "kotlin", "standalone-title": "kotlin", "static-files": "cli",
    "static-files-title": "cli", "cli-kotlin": "cli", "cli-kotlin-title": "cli",
    "cli-install": "cli", "cli-run": "cli", "cli-test": "cli",
    "cli-typed": "cli", "cli-directory": "cli", "direct-https": "cli",
    integrations: "integrations", "integrations-title": "integrations",
    deploy: "deployment", "deploy-title": "deployment",
  };
  const anchor = location.hash.slice(1);
  const guide = docsAnchors[anchor];
  const page = location.pathname === "/docs.html" && Object.hasOwn(docsAnchors, anchor)
    ? `/docs/${guide}/`
    : pages[location.pathname];
  if (page) location.replace(page + location.search + location.hash);
})();
