"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { mountKotlinEditor } from "@/lib/kotlin-editor";
import { playground, previewDraftKey as draftKey, previewExample, previewIntentKey } from "@/lib/playground";

const previewApi = "/api/previews";
const returnTo = new URLSearchParams({ rd: playground.href }).toString();
const defaultSignIn = "/oauth2/start?" + returnTo;

type Preview = {
  id: string;
  status: "creating" | "starting" | "ready" | "failed" | "stopping";
  expiresAt: number;
  url: string;
  logs?: string;
};

type Session = "checking" | "signed-out" | "signed-in" | "unavailable";

function readPreviewIntent(id: string | null) {
  if (!id) return;
  try {
    const saved = sessionStorage.getItem(previewIntentKey);
    if (!saved) return;
    const intent: { id?: unknown; source?: unknown } | null = JSON.parse(saved);
    if (intent?.id === id && typeof intent.source === "string") return { id, source: intent.source };
  } catch {
    // A missing or unreadable intent leaves the manual preview flow available.
  }
}

function isActive(preview: Preview | undefined) {
  return preview !== undefined && ["creating", "starting", "ready", "stopping"].includes(preview.status);
}

function PreviewSwagger({ url }: { url: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = frame.current;
    const viewer = new URL("/__ktserve/swagger/", url);
    if (!element || viewer.origin === location.origin) return;

    function receive(event: MessageEvent) {
      if (event.source === element?.contentWindow && event.origin === viewer.origin &&
          event.data === "ktserve:swagger-ready") setReady(true);
    }

    window.addEventListener("message", receive);
    element.src = viewer.href;
    return () => window.removeEventListener("message", receive);
  }, [url]);

  return (
    <section hidden={!ready} className="min-w-0 overflow-hidden rounded-md border" aria-labelledby="preview-swagger-title">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
        <h2 id="preview-swagger-title" className="font-semibold">Swagger UI</h2>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline"><a href={new URL("/__ktserve/swagger/", url).href} target="_blank" rel="noreferrer">Open in new tab</a></Button>
          <Button asChild size="sm" variant="ghost"><a href={new URL("/openapi.json", url).href} target="_blank" rel="noreferrer">OpenAPI JSON</a></Button>
        </div>
      </header>
      <iframe ref={frame} className="block h-[36rem] w-full bg-white" title="Preview API Swagger UI"
        sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" />
    </section>
  );
}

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
  const getSource = useRef<() => string>(() => previewExample);
  const [source, setSource] = useState(previewExample);
  const [editor, setEditor] = useState<"loading" | "ready" | "plain">("loading");
  const [session, setSession] = useState<Session>("checking");
  const [signIn, setSignIn] = useState(defaultSignIn);
  const [preview, setPreview] = useState<Preview>();
  const [path, setPath] = useState("/health");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const id = preview?.id;
  const active = isActive(preview);

  const deploy = useCallback(async (content: string) => {
    setPending(true);
    setError("");
    try {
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
  }, []);

  useEffect(() => {
    if (session !== "signed-in") return;
    const element = host.current;
    if (!element) return;
    const abort = new AbortController();
    let readEditor: (() => string) | undefined;
    const initial = sessionStorage.getItem(draftKey) ?? previewExample;
    setSource(initial);
    setEditor("loading");
    mountKotlinEditor(element, initial, abort.signal, instance => {
      readEditor = () => instance.getCode();
      getSource.current = readEditor;
      setEditor("ready");
    }, { label: "Kotlin source", lineNumbers: true }).catch(() => {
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
    const query = new URLSearchParams(location.search);
    const intent = readPreviewIntent(query.get("deploy"));
    async function restore() {
      const response = await fetch("/oauth2/auth", { cache: "no-store", redirect: "manual", signal: abort.signal });
      if (abort.signal.aborted) return;
      if (response.status === 401) {
        if (intent) {
          const queryAfterSignIn = new URLSearchParams({ deploy: intent.id, signedIn: "1" });
          const destination = `${playground.href}?${queryAfterSignIn}`;
          const login = `/oauth2/start?${new URLSearchParams({ rd: destination })}`;
          if (query.get("signedIn") !== "1") {
            location.replace(login);
            return;
          }
          setSignIn(login);
        }
        setSession("signed-out");
      } else if (response.status === 202) {
        const previews = await request<Preview[]>(previewApi, { signal: abort.signal });
        if (abort.signal.aborted) return;
        const current = previews.find(isActive) ?? previews.at(-1);
        setPreview(current);
        if (intent) {
          sessionStorage.setItem(draftKey, intent.source);
          // Consume before submitting so a reload or OAuth callback replay cannot start it again.
          sessionStorage.removeItem(previewIntentKey);
          history.replaceState(history.state, "", playground.href);
        }
        setSession("signed-in");
        if (intent && isActive(current)) setError("Stop the current preview to deploy this draft.");
        else if (intent) void deploy(intent.source);
      } else setSession("unavailable");
    }
    restore().catch(() => {
      if (!abort.signal.aborted) setSession("unavailable");
    });
    return () => abort.abort();
  }, [deploy]);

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
      <Card className="max-w-lg" aria-busy={session === "checking"}>
        <CardHeader>
          <h2 className="text-lg font-semibold">Sign in to deploy</h2>
          <CardDescription>Use your Logto account to open the Kotlin editor.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild><a href={signIn} onClick={(event) => {
            if (session === "checking") event.preventDefault();
            else rememberLinkedSource();
          }}>Sign in with Logto</a></Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid w-full min-w-0 gap-3">
      <section className="code-surface preview-editor" aria-labelledby="preview-editor-title">
        <header className="console-bar">
          <h2 id="preview-editor-title" className="console-label"><Code2 aria-hidden="true" className="size-3.5" /> Kotlin</h2>
        </header>
        <div ref={host} className="console-code kotlin-editor" hidden={editor === "plain"} />
        {editor === "loading" && <p className="px-4 pb-3 text-sm text-muted-foreground" role="status">Loading the Kotlin editor…</p>}
        {editor === "plain" && (
          <>
            <textarea aria-label="Kotlin source" className="console-code block w-full resize-y bg-transparent" value={source}
              onChange={event => {
                setSource(event.target.value);
                sessionStorage.setItem(draftKey, event.target.value);
              }} spellCheck={false} />
            <p className="px-4 pb-3 text-sm text-muted-foreground">Autocomplete is temporarily unavailable.</p>
          </>
        )}
      </section>
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending || active || editor === "loading"} onClick={() => deploy(currentSource())}>Deploy preview</Button>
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
      {endpoint && preview && <PreviewSwagger key={preview.url} url={preview.url} />}
    </div>
  );
}
