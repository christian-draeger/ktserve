import health from "@/public/examples/health.json";

const file = "health.json";
const loopback = "http://127.0.0.1:8080";
const serverArgs = ["serve", "./public"];
const kotlinNote = "The browser compiles this Kotlin example with Java 21 inside its Linux guest. The runtime loads on demand, and compilation can take a minute.";

export const terminalExamples = ([
  {
    id: "folder",
    label: "Serve folder",
    file,
    body: JSON.stringify(health),
    serverArgs,
    serverCommand: `./ktserve ${serverArgs.join(" ")}`,
    curlArgs: ["-fsS", `${loopback}/${file}`],
    note: "A whole Linux system runs in your browser via WebAssembly, right on your device. Make yourself at home in the shell.",
  },
  {
    id: "route",
    label: "Kotlin route",
    serverCommand: `./ktserve run - <<< 'get("/health") { text("ok") }'`,
    curlArgs: ["-fsS", `${loopback}/health`],
    body: "ok",
    note: kotlinNote,
  },
  {
    id: "app",
    label: "Kotlin app",
    serverCommand: `./ktserve run --source - <<'KOTLIN'
import codes.draeger.ktserve.*

fun main() = serve(port = 8080) {
    get("/") { text("Hello from ktServe") }
    get("/health") { text("ok") }
}
KOTLIN`,
    curlArgs: ["-fsS", `${loopback}/`],
    body: "Hello from ktServe",
    note: kotlinNote,
  },
] as const).map(example => ({
  ...example,
  curlCommand: `curl ${example.curlArgs.join(" ")}`,
}));

export type TerminalExample = (typeof terminalExamples)[number];
