"use client";

import { useEffect, useRef, useState } from "react";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import type { KernelHandle } from "unkernel/web";
import type { TerminalExample } from "@/lib/terminal-example";
import "@xterm/xterm/css/xterm.css";

const assetPath = "/browser-terminal";

function openTerminal(element: HTMLDivElement, readOnly: boolean) {
  const terminal = new Terminal({
    disableStdin: readOnly,
    screenReaderMode: true,
    cursorBlink: !readOnly,
    fontSize: 12,
    theme: { background: "#100d1c", foreground: "#ded3f4" },
  });
  const fit = new FitAddon();
  terminal.loadAddon(fit);
  terminal.open(element);
  terminal.textarea?.setAttribute("aria-label", readOnly ? "ktServe server output" : "Linux guest shell input");
  fit.fit();
  const observer = new ResizeObserver(() => fit.fit());
  observer.observe(element);
  return { terminal, dispose: () => { observer.disconnect(); terminal.dispose(); } };
}

function streamToTerminal(output: ReadableStream<Uint8Array>, terminal: Terminal, signal: AbortSignal) {
  return output.pipeTo(new WritableStream({
    write: bytes => new Promise<void>(resolve => {
      function done() {
        signal.removeEventListener("abort", done);
        resolve();
      }
      signal.addEventListener("abort", done, { once: true });
      terminal.write(bytes, done);
    }),
  }), { signal });
}

async function fetchAsset(name: string, signal: AbortSignal) {
  const response = await fetch(`${assetPath}/${name}`, { signal });
  if (!response.ok) throw new Error(`Could not load ${name} (HTTP ${response.status}).`);
  return response;
}

async function installExecutable(kernel: KernelHandle, path: string, input: Uint8Array | string, signal: AbortSignal) {
  const result = await kernel.exec("/bin/sh", ["-c", 'cat > "$1" && chmod 755 "$1"', "install", path], { input, signal });
  if (result.exitCode !== 0) throw new Error(`Could not install ${path} in the Linux guest.`);
}

async function unpackRuntime(kernel: KernelHandle, archive: Response, signal: AbortSignal) {
  if (!archive.body) throw new Error("The Kotlin runtime archive was empty.");
  const tar = await kernel.spawn("tar", ["-xzf", "-", "-C", "/tmp"], { pty: false, signal });
  const [end, stderr] = await Promise.all([
    tar.ended,
    new Response(tar.stderr).text(),
    archive.body.pipeTo(tar.stdin, { signal }),
  ]);
  if (end.type !== "exit" || end.code !== 0) {
    throw new Error(`Could not unpack the Kotlin runtime. ${stderr.trim()}`);
  }
}

export default function BrowserTerminal({ example }: { example: TerminalExample }) {
  const serverHost = useRef<HTMLDivElement>(null);
  const clientHost = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Loading browser runtime…");

  useEffect(() => {
    if (!serverHost.current || !clientHost.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    const server = openTerminal(serverHost.current, true);
    const client = openTerminal(clientHost.current, false);
    let vm: KernelHandle | undefined;

    function fail(error: unknown) {
      if (signal.aborted) return;
      setStatus(error instanceof Error ? error.message : "The browser terminal stopped.");
      controller.abort();
      vm?.stop();
    }

    async function run() {
      const { checkSupport, createKernel } = await import("unkernel/web");
      const support = await checkSupport();
      signal.throwIfAborted();
      if (!support.ok) throw new Error("This browser cannot run the Linux guest. Use the copyable example instead.");

      const isKotlin = example.id !== "folder";
      setStatus(isKotlin ? "Loading the Kotlin runtime and starting Debian…" : "Starting Debian…");
      const binary = fetchAsset("ktserve-linux-aarch64", signal).then(async response => new Uint8Array(await response.arrayBuffer()));
      const kotlin = isKotlin ? Promise.all([
        fetchAsset("kotlin-runtime.tar.gz", signal),
        fetchAsset("ktserve-jvm.sh", signal).then(response => response.text()),
      ]) : undefined;
      const distro = new URL(`${assetPath}/debian.erofs`, location.origin);
      const boot = fetch(distro, { method: "HEAD", cache: "no-store", signal }).then(response => {
        signal.throwIfAborted();
        if (!response.ok) throw new Error("Could not load the Debian guest image.");
        // Range requests must not reuse cached validators from a previous deploy.
        const revision = response.headers.get("etag") ?? response.headers.get("last-modified");
        if (revision) distro.searchParams.set("revision", revision);
        return createKernel({
          worker: true,
          cpus: 1,
          memoryMiB: isKotlin ? 512 : 192,
          kernel: new URL(`${assetPath}/unkernel.wasm`, location.origin),
          distro: distro.href,
        });
      }).then(kernel => {
        if (signal.aborted) {
          kernel.stop();
          signal.throwIfAborted();
        }
        vm = kernel;
        return kernel;
      });
      const [kernel, executable, runtime] = await Promise.all([boot, binary, kotlin]);
      signal.throwIfAborted();

      const nativePath = isKotlin ? "/tmp/ktserve-native" : "/tmp/ktserve";
      await installExecutable(kernel, nativePath, executable, signal);
      if (runtime) {
        const [archive, launcher] = runtime;
        setStatus("Installing Kotlin and Java in the Linux guest…");
        await unpackRuntime(kernel, archive, signal);
        await installExecutable(kernel, "/tmp/ktserve", launcher, signal);
      } else if (example.id === "folder") {
        const files = await kernel.exec("/bin/sh", ["-c", `mkdir -p /tmp/public && cat > /tmp/public/${example.file}`], {
          input: `${example.body}\n`, signal,
        });
        if (files.exitCode !== 0) throw new Error("Could not create the example in the Linux guest.");
      }

      setStatus(isKotlin ? "Compiling Kotlin in this browser…" : "Starting ktServe…");
      const [serverFile, serverArgs] = example.id === "folder"
        ? ["/tmp/ktserve", example.serverArgs] as const
        : ["/bin/bash", ["-c", example.serverCommand]] as const;
      const serverPty = await kernel.spawn(serverFile, serverArgs, {
        cwd: "/tmp", env: { PORT: "8080", BIND_HOST: "127.0.0.1" }, signal,
        cols: server.terminal.cols, rows: server.terminal.rows,
      });
      signal.throwIfAborted();
      server.terminal.onResize(size => serverPty.resize(size.cols, size.rows));
      server.terminal.writeln(`$ ${example.serverCommand.replace(/\n/g, "\r\n")}`);
      void streamToTerminal(serverPty.output, server.terminal, signal).catch(fail);

      const retries = isKotlin ? ["--retry", "180", "--retry-delay", "1", "--retry-max-time", "180"] : ["--retry", "4"];
      const response = await Promise.race([
        kernel.exec("curl", [...retries, "--retry-connrefused", "--max-time", "5", ...example.curlArgs], { signal }),
        serverPty.ended.then(() => { throw new Error("ktServe stopped before responding. See the server output."); }),
      ]);
      if (response.exitCode !== 0) throw new Error("ktServe did not answer on port 8080.");
      signal.throwIfAborted();
      client.terminal.writeln(`$ ${example.curlCommand}`);
      const output = response.stdout.replace(/\r?\n/g, "\r\n");
      client.terminal.write(output.endsWith("\r\n") ? output : `${output}\r\n`);

      const terminal = client.terminal;
      const shell = await kernel.spawn("/bin/bash", [], {
        cwd: "/tmp", cols: terminal.cols, rows: terminal.rows, env: { TERM: "xterm-256color" }, signal,
      });
      signal.throwIfAborted();
      terminal.onData(data => { void shell.write(data).catch(fail); });
      terminal.onResize(size => shell.resize(size.cols, size.rows));
      void streamToTerminal(shell.output, terminal, signal).catch(fail);
      void shell.ended.then(() => {
        if (!signal.aborted) setStatus("Terminal closed. Stop the guest to start a new session.");
      });
      void serverPty.ended.then(() => {
        if (!signal.aborted) setStatus("The ktServe server stopped.");
      });
      setStatus("ktServe is listening on port 8080 in this browser.");
    }

    void run().catch(fail);
    return () => {
      controller.abort();
      vm?.stop();
      server.dispose();
      client.dispose();
    };
  }, [example]);

  return (
    <>
      <section className="terminal-pane" aria-labelledby="browser-terminal-server">
        <header><h2 id="browser-terminal-server">Server</h2></header>
        <div ref={serverHost} className="browser-terminal-screen" aria-label="ktServe server output" />
      </section>
      <section className="terminal-pane" aria-labelledby="browser-terminal-client">
        <header><h2 id="browser-terminal-client">Client</h2></header>
        <div ref={clientHost} className="browser-terminal-screen" aria-label="Linux guest shell" />
      </section>
      <p className="browser-terminal-status" role="status">{status}</p>
    </>
  );
}
