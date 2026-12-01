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

fun main() = serve(
    port = 8080,
    limits = ServerLimits(responseBodyBytes = 2 * 1024 * 1024),
) {
    install(accessLog())
    install(openApi(title = "ktServe Preview", version = "1.0") {
        serveAt("/openapi.json")
        swaggerUi()
    })
    api { get("/health") { "ok" } }
}`;
