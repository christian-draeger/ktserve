export const playground = {
  href: "/docs/playground/",
  title: "Live Preview",
  description: "Deploy your own ktServe API with a temporary HTTPS URL.",
};

export const previewDraftKey = "ktserve-docs-preview-source";
export const previewIntentKey = "ktserve-docs-preview-intent";

export const previewExample = `import codes.draeger.ktserve.*
import codes.draeger.ktserve.accesslog.accessLog
import codes.draeger.ktserve.openapi.openApi

fun main() = serve(port = 8080) {
    install(accessLog())
    install(openApi("ktServe Preview", "1.0") {
        serveAt("/openapi.json")
    })
    api { get("/health") { "ok" } }
}`;
