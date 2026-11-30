# ktServe Maven releases

ktServe is available on Maven Central under the verified `codes.draeger` domain namespace. Kotlin and Java imports use `codes.draeger.ktserve`.

A Kotlin/JVM application on JDK 21 can use the following dependency. In a Kotlin Multiplatform project, place the dependency in the source set that uses ktServe. Shared routing can live in `commonMain`. Server startup uses the platform source set.

```kotlin
repositories { mavenCentral() }

dependencies {
    implementation("codes.draeger:ktserve:0.4.0")
}
```

Gradle reads the root module metadata and selects JVM, Linux x86_64, Linux ARM64 or macOS ARM64. Native variants include their C interop libraries. For a JVM project with a Maven `pom.xml`, use `codes.draeger:ktserve-jvm` at the same version. Maven Central provides the standalone library. Ktor and WebFlux adapters are available as checkout integrations.

## Stage and test a version

Use an Apple Silicon macOS host with full Xcode and JDK 21, or run **ktServe Maven staging** in GitHub Actions. Build all variants together so the root metadata links to the exact same version on every platform.

```sh
project=components/ktserve
version="${KTSERVE_VERSION:?Set KTSERVE_VERSION to the version you want to stage}"
"$project/gradlew" -p "$project" "-Pktserve.version=$version" \
  publishAllPublicationsToStagingRepository
"$project/gradlew" -p "$project/examples/hello-jvm" "-Pktserve.version=$version" run
```

The repository is under `components/ktserve/build/maven-staging/<version>/`. With the version property set, the examples resolve from that repository and disable their composite build. Check the running JVM example with `curl -fsS http://127.0.0.1:8080/health`. CI also tests the packaged Native library by linking independent consumers and running their executables on all three Native targets.

## Rehearse a security patch

Run **ktServe Maven staging** on the patch branch with the intended version and **Rehearse patch signing** selected. It checks the resolved Core and extension dependencies against OSV, runs the independent consumers, and signs and verifies the staged files with a disposable key. Download the dependency evidence and review any advisory before promotion. The rehearsal produces no Central deployment.

To publish a confirmed fix, follow the normal tag workflow with the agreed version. Verify the upgrade against Maven Central and publish the coordinated advisory with affected versions and migration instructions. See the [security policy](../../SECURITY.md).

## Publish from GitHub Actions

1. Set [`VERSION`](VERSION) to a new Maven version in the release commit. The standalone library and all optional extensions use that same version. A push to `main` that changes ktServe or a manual staging run on `main` builds the joint archive and tests independent consumers on the JVM, Linux x86-64, Linux ARM64 and macOS ARM64.
2. For the first extension preview, complete the controlled benchmark on the exact release candidate and link the results in the release notes. This includes the zero-extension comparison and the access-log comparison. [Extension performance gate](https://github.com/christian-draeger/ktserve/issues/225)
3. Publish a GitHub Release from that commit with a tag consisting of `v` followed by the version. The tag supplies the Maven version. The release reuses the successful staging archive for the same commit and version, verifies its SHA-256 digest, and signs the tested files. If staging is in progress, the release waits for it. If no matching archive is available, the release builds and tests the artifacts itself.
4. The workflow submits the signed bundle for automatic publication and waits for Central to report `PUBLISHED`. It checks the public variants and runs the independent JVM extension consumer against `mavenCentral()`. The Actions summary records the staging run, archive digest, and Central deployment ID.

Configure the GitHub `maven-central` environment for release tags matching `v*`. Use these environment secrets, named as in the [Kotlin library template](https://github.com/christian-draeger/kotlin-library-template/blob/main/INITIAL_SETUP.md).

| Secret | Value |
| --- | --- |
| `MAVEN_CENTRAL_USERNAME` | The username from a Central Portal user token with publishing access to `codes.draeger`. |
| `MAVEN_CENTRAL_PASSWORD` | The password from the same Central Portal user token. |
| `SIGNING_IN_MEMORY_KEY` | The ASCII-armored private release key or the base64 key body used by the template. |
| `SIGNING_IN_MEMORY_KEY_ID` | The primary release key fingerprint. |
| `SIGNING_IN_MEMORY_KEY_PASSWORD` | The release key passphrase when the key is protected. |

If only verification fails, rerun the failed jobs to check the same deployment. To repeat the public checks for an already published version, run **ktServe Maven staging** with that version and **Check an existing public release** selected. The verification uses the consumer example from the matching Git tag. If the upload step failed without returning an ID, check Central Portal before retrying the upload. Central versions are immutable. [Generate a Portal token](https://central.sonatype.org/publish/generate-portal-token/) · [Publisher API](https://central.sonatype.org/publish/publish-portal-api/)

## Publish via the Central Portal

1. Verify `codes.draeger` in the [Central Publisher Portal](https://central.sonatype.com/). The repository and Maven POM declare the [Apache License 2.0](../../LICENSE). [Namespace verification](https://central.sonatype.org/register/namespace/)
2. Make the public part of the release PGP key available to Central. Download `ktserve-extension-preview-<version>` from the successful staging run for the release revision. With the release key in the local GnuPG keyring, run the command below from the repository root. [Signing requirements](https://central.sonatype.org/publish/requirements/gpg/)
3. Upload the signed ZIP via Central Portal and review the validation result before publishing. [Central Portal bundle upload](https://central.sonatype.org/publish/publish-portal-upload/)
4. Once Central lists the version, run the public release verification from GitHub Actions. Publish an updated version for follow-up changes. [Central version immutability](https://central.sonatype.org/publish/requirements/immutability/)

```sh
version="${KTSERVE_VERSION:?Set KTSERVE_VERSION to the version you want to publish}"
python3 scripts/package-ktserve-maven.py /path/to/staged-repository "$version" \
  "$RELEASE_KEY_FINGERPRINT" "ktserve-$version-central.zip" --include-extensions
```

The staging directory is the one containing `codes/draeger/`. The command checks the full set of versioned JVM and Native artifacts, verifies their checksums, signs the existing files through GnuPG and writes the Central directory layout into the ZIP. GnuPG prompts locally if the key needs a passphrase. The manual Portal upload uses your Portal session.
