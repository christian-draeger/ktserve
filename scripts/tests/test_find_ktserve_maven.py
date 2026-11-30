import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest


SCRIPT = Path(__file__).resolve().parents[1] / "find-ktserve-maven.sh"
REPOSITORY = "owner/ktserve"
SHA = "c" * 40
DIGEST = "a" * 64
JOBS = [
    "Stage Maven artifacts",
    "Test Linux consumer (x86_64)",
    "Test Linux consumer (aarch64)",
    "Stage and test the extension preview",
    "Test the extension preview on Linux (x86_64)",
    "Test the extension preview on Linux (aarch64)",
]


class FindKtServeMavenTest(unittest.TestCase):
    def test_reuse_requires_combined_archive_and_all_consumer_jobs(self):
        cases = [
            ("ktserve-extension-preview-1.2.3", JOBS, True),
            ("ktserve-extension-preview-1.2.3", JOBS[:-1], False),
            ("ktserve-maven-1.2.3", JOBS, False),
        ]
        for archive, job_names, should_reuse in cases:
            with self.subTest(archive=archive, jobs=len(job_names)), TemporaryDirectory() as directory:
                output = Path(directory) / "outputs"
                output.touch()
                gh = Path(directory) / "gh"
                gh.write_text(
                    '#!/usr/bin/env bash\n'
                    'case "$4" in\n'
                    '  */workflows/*/runs) printf "%s\\n" "$KTSERVE_TEST_RUNS" ;;\n'
                    '  */artifacts) printf "%s\\n" "$KTSERVE_TEST_ARTIFACTS" ;;\n'
                    '  */jobs) printf "%s\\n" "$KTSERVE_TEST_JOBS" ;;\n'
                    '  *) exit 1 ;;\n'
                    'esac\n'
                )
                gh.chmod(0o755)
                runs = {"workflow_runs": [{
                    "id": 123, "head_sha": SHA, "head_branch": "main", "event": "push",
                    "path": ".github/workflows/ktserve-maven.yml", "conclusion": "success",
                    "status": "completed", "repository": {"full_name": REPOSITORY},
                    "head_repository": {"full_name": REPOSITORY},
                }]}
                artifacts = {"artifacts": [{
                    "id": 456, "name": archive, "expired": False, "digest": f"sha256:{DIGEST}",
                    "workflow_run": {
                        "id": 123, "repository_id": 789, "head_repository_id": 789, "head_sha": SHA,
                    },
                }]}
                jobs = {"jobs": [{"name": name, "conclusion": "success"} for name in job_names]}
                env = dict(
                    os.environ, PATH=f"{directory}{os.pathsep}{os.environ['PATH']}",
                    GITHUB_OUTPUT=str(output), GITHUB_REPOSITORY=REPOSITORY,
                    GITHUB_REPOSITORY_ID="789", GITHUB_SHA=SHA, KTSERVE_TEST_RUNS=json.dumps(runs),
                    KTSERVE_TEST_ARTIFACTS=json.dumps(artifacts), KTSERVE_TEST_JOBS=json.dumps(jobs),
                )
                subprocess.run(
                    ["bash", SCRIPT, "1.2.3"], cwd=SCRIPT.parents[1], env=env, check=True,
                    capture_output=True, text=True, timeout=10,
                )
                expected = f"run_id=123\nartifact_id=456\nartifact_digest={DIGEST}\n" if should_reuse else ""
                self.assertEqual(output.read_text(), expected)
