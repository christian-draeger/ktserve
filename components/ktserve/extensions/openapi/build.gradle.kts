import java.util.Base64
import java.util.zip.ZipFile
import org.gradle.jvm.tasks.Jar
import org.jetbrains.kotlin.gradle.dsl.KotlinMultiplatformExtension

plugins {
    kotlin("plugin.serialization") version "2.4.21"
}

val swaggerUiVersion = "5.36.0"
val swaggerUiDistribution = configurations.create("swaggerUiDistribution") {
    isCanBeConsumed = false
    isTransitive = false
}
dependencies.add(swaggerUiDistribution.name, "org.webjars.npm:swagger-ui-dist:$swaggerUiVersion")

val generatedSwaggerUi = layout.buildDirectory.dir("generated/swaggerUi")
val generateSwaggerUiAssets = tasks.register("generateSwaggerUiAssets") {
    inputs.files(swaggerUiDistribution)
    inputs.property("swaggerUiVersion", swaggerUiVersion)
    outputs.dir(generatedSwaggerUi)
    doLast {
        val output = generatedSwaggerUi.get().asFile
        output.mkdirs()
        val assets = ZipFile(swaggerUiDistribution.singleFile).use { archive ->
            val prefix = "META-INF/resources/webjars/swagger-ui-dist/$swaggerUiVersion/"
            fun read(name: String): ByteArray = archive.getInputStream(checkNotNull(archive.getEntry(prefix + name)) {
                "Missing Swagger UI asset $name in version $swaggerUiVersion"
            }).use { it.readBytes() }

            val notices = listOf("LICENSE", "NOTICE", "swagger-ui-bundle.js.LICENSE.txt")
                .joinToString("\n\n") { name -> "Swagger UI $swaggerUiVersion $name\n${read(name).decodeToString()}" }
            output.resolve("swagger-ui-notices.txt").writeText(notices)
            mapOf(
                "swaggerUiBundle" to read("swagger-ui-bundle.js"),
                "swaggerUiStylesheet" to read("swagger-ui.css"),
                "swaggerUiNotices" to notices.encodeToByteArray(),
            )
        }
        val encoder = Base64.getEncoder()
        // Keep individual literals below the JVM constant limit and decode only on UI startup.
        val chunkSize = 12 * 1024
        output.resolve("SwaggerUiAssets.kt").writeText(buildString {
            appendLine("package codes.draeger.ktserve.openapi")
            appendLine()
            appendLine("import kotlin.io.encoding.Base64")
            for ((function, bytes) in assets) {
                appendLine()
                appendLine("internal fun $function(): ByteArray {")
                appendLine("    val bytes = ByteArray(${bytes.size})")
                for (offset in bytes.indices step chunkSize) {
                    val chunk = encoder.encodeToString(bytes.copyOfRange(offset, minOf(offset + chunkSize, bytes.size)))
                    appendLine("    Base64.decodeIntoByteArray(\"$chunk\", bytes, $offset)")
                }
                appendLine("    return bytes")
                appendLine("}")
            }
        })
    }
}

tasks.withType<Jar>().configureEach {
    from(generateSwaggerUiAssets) {
        include("swagger-ui-notices.txt")
        into("META-INF/ktserve-openapi")
    }
}

extensions.configure<KotlinMultiplatformExtension> {
    sourceSets.commonMain { kotlin.srcDir(generateSwaggerUiAssets) }
    sourceSets.commonMain.dependencies {
        api("org.jetbrains.kotlinx:kotlinx-serialization-json:1.11.0")
    }
    sourceSets.jvmTest.dependencies {
        implementation(project(":ktserve-validation"))
    }
}
