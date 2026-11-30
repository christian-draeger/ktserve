package codes.draeger.ktserve.openapi

import codes.draeger.ktserve.ExtensionStartup
import codes.draeger.ktserve.redirect
import codes.draeger.ktserve.response
import codes.draeger.ktserve.staticFile
import kotlinx.serialization.json.JsonPrimitive

internal fun ExtensionStartup.registerSwaggerUi(mount: String, documentPath: String) {
    val index = response(swaggerUiHtml.encodeToByteArray(), contentType = "text/html; charset=UTF-8")
    get("$mount/") { index }
    if (mount.isNotEmpty()) {
        val canonical = redirect("${mount.substringAfterLast('/')}/")
        get(mount) { canonical }
    }

    val relativeDocument = "./" + "../".repeat(mount.count { it == '/' }) + documentPath.drop(1)
    val initializer = """
        SwaggerUIBundle({
            dom_id: "#swagger-ui",
            url: ${JsonPrimitive(relativeDocument)},
            deepLinking: true,
            queryConfigEnabled: false,
            validatorUrl: null
        });
    """.trimIndent()

    staticFile("$mount/swagger-ui.css", swaggerUiStylesheet())
    staticFile("$mount/swagger-ui-bundle.js", swaggerUiBundle())
    staticFile("$mount/swagger-initializer.js", initializer.encodeToByteArray())
    staticFile("$mount/swagger-ui-notices.txt", swaggerUiNotices())
}

private val swaggerUiHtml = """
    <!doctype html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Swagger UI</title>
      <link rel="stylesheet" href="./swagger-ui.css">
      <script defer src="./swagger-ui-bundle.js"></script>
      <script defer src="./swagger-initializer.js"></script>
    </head>
    <body>
      <div id="swagger-ui"></div>
    </body>
    </html>
""".trimIndent()
