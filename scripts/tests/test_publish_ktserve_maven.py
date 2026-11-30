import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest


SCRIPT = Path(__file__).resolve().parents[1] / "publish-ktserve-maven.sh"
MAVEN_GROUP = "https://repo.maven.apache.org/maven2/codes/draeger"


class PublishKtServeMavenTest(unittest.TestCase):
    def test_public_verification_checks_the_requested_artifact_variants(self):
        core = {"ktserve": "jar", "ktserve-jvm": "jar"}
        extensions = {"ktserve-opentelemetry": "jar", "ktserve-opentelemetry-jvm": "jar"}
        native_targets = ("linuxx64", "linuxarm64", "macosarm64")
        core.update({f"ktserve-{target}": "klib" for target in native_targets})
        for extension in ("access-log", "bearer", "cors", "openapi", "validation"):
            artifact = f"ktserve-{extension}"
            extensions[artifact] = "jar"
            extensions[f"{artifact}-jvm"] = "jar"
            extensions.update({f"{artifact}-{target}": "klib" for target in native_targets})

        for flags, modules in (([], core), (["--include-extensions"], {**core, **extensions})):
            with self.subTest(flags=flags), TemporaryDirectory() as directory:
                requests = Path(directory) / "requests"
                curl = Path(directory) / "curl"
                curl.write_text(
                    "#!/usr/bin/env bash\n"
                    "set -euo pipefail\n"
                    "[[ \"$*\" == *' --head '* ]]\n"
                    "printf '%s\\n' \"${!#}\" >> \"$KTSERVE_TEST_REQUESTS\"\n"
                    "printf 200\n"
                )
                curl.chmod(0o755)
                env = dict(os.environ, PATH=f"{directory}{os.pathsep}{os.environ['PATH']}",
                           KTSERVE_TEST_REQUESTS=str(requests))
                subprocess.run(["bash", SCRIPT, "public", "1.2.3", *flags], env=env,
                               check=True, capture_output=True, text=True, timeout=10)
                expected = [
                    f"{MAVEN_GROUP}/{module}/1.2.3/{module}-1.2.3.{suffix}"
                    for module, extension in modules.items()
                    for suffix in ("pom", "module", extension, f"{extension}.asc")
                ]
                self.assertCountEqual(requests.read_text().splitlines(), expected)
