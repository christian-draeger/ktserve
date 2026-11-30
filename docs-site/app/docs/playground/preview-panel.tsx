"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { playground } from "@/lib/playground";

const draftKey = "ktserve-docs-preview-source";
const example = `import codes.draeger.ktserve.serve
import codes.draeger.ktserve.text

//sampleStart
fun main() = serve(port = 8080) {
    get("/hello") { text("Hello, world!") }
}
//sampleEnd`;
const previewApi = "/api/previews";
const returnTo = new URLSearchParams({ rd: playground.href }).toString();

type Preview = {
  id: string;
  status: "creating" | "starting" | "ready" | "failed" | "stopping";
  expiresAt: number;
  url: string;
  logs?: string;
};

type Session = "checking" | "signed-out" | "signed-in" | "unavailable";

function rememberLinkedSource() {
  const source = new URLSearchParams(location.hash.slice(1)).get("code");
  if (source === null) return;
  sessionStorage.setItem(draftKey, source);
  history.replaceState(history.state, "", location.pathname + location.search);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, cache: "no-store", redirect: "manual" });
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) {
    throw new Error(body?.error ?? "The preview service could not complete the request.");
  }
  return body as T;
}

export function PreviewPanel() {
  const host = useRef<HTMLDivElement>(null);
  const getSource = useRef<() => string>(() => example);
  const [source, setSource] = useState(example);
  const [editor, setEditor] = useState<"loading" | "ready" | "plain">("loading");
  const [session, setSession] = useState<Session>("checking");
  const [preview, setPreview] = useState<Preview>();
  const [path, setPath] = useState("/hello");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const id = preview?.id;
  const active = preview && ["creating", "starting", "ready", "stopping"].includes(preview.status);

  useEffect(() => {
    if (session !== "signed-in") return;
    const element = host.current;
    if (!element) return;
    const abort = new AbortController();
    let readEditor: (() => string) | undefined;
    const initial = sessionStorage.getItem(draftKey) ?? example;
    setSource(initial);
    setEditor("loading");
    async function mount(container: HTMLDivElement) {
      const [module, versions] = await Promise.all([
        import("kotlin-playground"),
        request<Array<{ version: string }>>("/api/preview-compiler/versions", { signal: abort.signal }),
      ]);
      if (abort.signal.aborted) return;
      const version = versions[0]?.version;
      if (!version) throw new Error("The compiler version is unavailable.");
      const node = document.createElement("code");
      node.setAttribute("theme", "darcula");
      node.setAttribute("data-autocomplete", "true");
      node.setAttribute("highlight-on-fly", "true");
      node.setAttribute("data-crosslink", "disabled");
      node.setAttribute("lines", "true");
      node.textContent = initial;
      container.append(node);
      await module.default(node, {
        server: location.origin + "/api/preview-compiler",
        version,
        getInstance(instance) {
          if (abort.signal.aborted) return;
          readEditor = () => instance.getCode();
          getSource.current = readEditor;
          setEditor("ready");
        },
      });
    }
    mount(element).catch(() => {
      if (!abort.signal.aborted) setEditor("plain");
    });
    return () => {
      abort.abort();
      if (readEditor) sessionStorage.setItem(draftKey, readEditor());
      element.replaceChildren();
    };
  }, [session]);

  useEffect(() => {
    rememberLinkedSource();
    const abort = new AbortController();
    async function restore() {
      const response = await fetch("/oauth2/auth", { cache: "no-store", redirect: "manual", signal: abort.signal });
      if (response.status === 401) setSession("signed-out");
      else if (response.status === 202) {
        const previews = await request<Preview[]>(previewApi, { signal: abort.signal });
        setPreview(previews.find(item => item.status !== "failed") ?? previews.at(-1));
        setSession("signed-in");
      } else setSession("unavailable");
    }
    restore().catch(() => {
      if (!abort.signal.aborted) setSession("unavailable");
    });
    return () => abort.abort();
  }, []);

  useEffect(() => {
    if (!active || !id || pending) return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const response = await fetch(previewApi + "/" + id, {
          cache: "no-store", redirect: "manual", signal: abort.signal,
        });
        if (response.status === 404) setPreview(undefined);
        else if (response.status === 401 || response.type === "opaqueredirect") {
          setSession("signed-out");
          setPreview(undefined);
        }
        else if (response.ok) {
          setPreview(await response.json() as Preview);
          timer = setTimeout(refresh, 2000);
        }
      } catch {
        if (!abort.signal.aborted) timer = setTimeout(refresh, 2000);
      }
    }
    timer = setTimeout(refresh, 1500);
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [id, active, pending]);

  function currentSource() {
    return editor === "ready" ? getSource.current() : source;
  }

  async function deploy() {
    setPending(true);
    setError("");
    try {
      const content = currentSource();
      sessionStorage.setItem(draftKey, content);
      setPreview(await request<Preview>(previewApi, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: content }),
      }));
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setPending(false);
    }
  }

  async function stop() {
    if (!id) return;
    setPending(true);
    setError("");
    try {
      await request<void>(previewApi + "/" + id, { method: "DELETE" });
      setPreview(undefined);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setPending(false);
    }
  }

  const endpoint = preview?.status === "ready"
    ? new URL(preview.url.replace(/\/$/, "") + (path.startsWith("/") && !path.startsWith("//") ? path : "/"))
    : undefined;
  if (endpoint) endpoint.hash = "";
  const curl = endpoint ? "curl '" + endpoint.href.replaceAll("'", "'\\''") + "'" : "";

  if (session === "unavailable") {
    return <p role="status">Preview deployment is temporarily unavailable.</p>;
  }

  if (session !== "signed-in") {
    return (
      <Card className="max-w-lg">
        <CardHeader>
          <h2 className="text-lg font-semibold">Sign in to deploy</h2>
          <CardDescription>Use your Logto account to open the Kotlin editor.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild><a href={"/oauth2/start?" + returnTo} onClick={rememberLinkedSource}>Sign in with Logto</a></Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid w-full min-w-0 gap-3">
      <div ref={host} className="preview-editor min-w-0 rounded-md border" hidden={editor === "plain"} />
      {editor === "loading" && <p role="status">Loading the Kotlin editor…</p>}
      {editor === "plain" && (
        <label className="grid gap-2">
          Kotlin source
          <textarea className="min-h-52 rounded-md border bg-background p-3 font-mono" value={source}
            onChange={event => {
              setSource(event.target.value);
              sessionStorage.setItem(draftKey, event.target.value);
            }} spellCheck={false} />
          <span className="text-sm text-muted-foreground">Autocomplete is temporarily unavailable.</span>
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending || !!active || editor === "loading"} onClick={deploy}>Deploy preview</Button>
        {active && <Button variant="outline" disabled={pending} onClick={stop}>Stop preview</Button>}
        <Button asChild variant="ghost"><a href={"/oauth2/sign_out?" + returnTo}
          onClick={() => sessionStorage.setItem(draftKey, currentSource())}>Sign out</a></Button>
      </div>
      {active && !endpoint && <p role="status">Starting your preview…</p>}
      {preview?.status === "failed" && <p role="status">The preview exited. Check the logs for details.</p>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {endpoint && preview && (
        <div className="grid gap-2 rounded-md border p-3">
          <a className="break-all text-primary underline" href={endpoint.href} target="_blank" rel="noreferrer">{endpoint.href}</a>
          <p className="text-sm text-muted-foreground">Available until {new Date(preview.expiresAt).toLocaleTimeString()}.</p>
          <label className="grid gap-1 text-sm">
            Request path
            <input className="w-full rounded-md border bg-background p-2 font-mono" value={path} onChange={event => setPath(event.target.value)} />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <code className="break-all text-sm">{curl}</code>
            <Button variant="outline" onClick={() => navigator.clipboard.writeText(curl)}>Copy curl</Button>
          </div>
        </div>
      )}
      {preview?.logs && (
        <details className="rounded-md border p-3">
          <summary className="cursor-pointer">Preview logs</summary>
          <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-all text-sm">{preview.logs}</pre>
        </details>
      )}
    </div>
  );
}
