"use client";

import { lazy, Suspense, useEffect, useRef, useState, type AnimationEvent } from "react";
import { Check, Code2, Copy, Terminal, Volume2, VolumeX } from "lucide-react";
import type { KotlinEditor } from "kotlin-playground";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { mountKotlinEditor } from "@/lib/kotlin-editor";
import { playground, previewExample, previewIntentKey } from "@/lib/playground";
import { terminalExamples } from "@/lib/terminal-example";
import { TerminalSound } from "@/lib/terminal-sound";

const BrowserTerminal = lazy(() => import("@/components/browser-terminal"));

const kotlinExamples = {
  minimal: `import codes.draeger.ktserve.*

fun main() = serve(port = 8080) {
    get("/health") { text("ok") }
}`,
  extensions: previewExample,
};
type KotlinExample = keyof typeof kotlinExamples;

const exampleTabClass = "h-7 px-2.5 text-xs text-muted-foreground data-[state=active]:bg-accent dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-accent";

function TerminalCommand({ command, label, className = "" }: { command: string; label: string; className?: string }) {
  return (
    <pre className={`terminal-code ${className}`} tabIndex={0} aria-label={label}><code>
      <span className="terminal-line" style={{ animationTimingFunction: `steps(${command.length + 2})` }}>
        <span className="terminal-prompt" aria-hidden="true">$ </span>{command}
      </span>
    </code></pre>
  );
}

export function HeroConsole() {
  const [example, setExample] = useState("kotlin");
  const [kotlinSelection, setKotlinSelection] = useState<KotlinExample>("minimal");
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState<string>();
  const [editorReady, setEditorReady] = useState(false);
  const [editorUnavailable, setEditorUnavailable] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [terminalSelection, setTerminalSelection] = useState("folder");
  const [terminalRunning, setTerminalRunning] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<KotlinEditor>(null);
  const kotlinDrafts = useRef({ ...kotlinExamples });
  const activeKotlinExample = useRef<KotlinExample>("minimal");
  const typingSound = useRef<TerminalSound>(null);
  const selectedTerminalExample = terminalExamples.find(demo => demo.id === terminalSelection);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const abort = new AbortController();
    mountKotlinEditor(element, kotlinDrafts.current[activeKotlinExample.current], abort.signal, instance => {
      const currentSource = kotlinDrafts.current[activeKotlinExample.current];
      if (instance.getCode() !== currentSource) {
        instance.codemirror.setValue(currentSource);
        instance.codemirror.clearHistory();
      }
      editor.current = instance;
      setEditorReady(true);
    }, { label: "Kotlin example editor" }).catch(() => {
      if (!abort.signal.aborted) setEditorUnavailable(true);
    });
    return () => {
      abort.abort();
      editor.current = null;
      element.replaceChildren();
    };
  }, []);

  useEffect(() => {
    if (editorReady && example === "kotlin") editor.current?.codemirror.refresh();
  }, [editorReady, example]);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function stopIfInactive() {
      if (document.hidden || reducedMotion.matches) typingSound.current?.stop();
    }
    document.addEventListener("visibilitychange", stopIfInactive);
    reducedMotion.addEventListener("change", stopIfInactive);
    return () => {
      document.removeEventListener("visibilitychange", stopIfInactive);
      reducedMotion.removeEventListener("change", stopIfInactive);
      typingSound.current?.dispose();
      typingSound.current = null;
    };
  }, []);

  function unlockSound() {
    if (!window.AudioContext || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      typingSound.current ??= new TerminalSound();
      typingSound.current.resume();
    } catch {
      // The typing animation remains available if the browser blocks audio.
    }
  }

  function selectExample(value: string) {
    setExample(value);
    if (value !== "shell") setTerminalRunning(false);
    setStatus("");
    setCopied(undefined);
    if (value === "shell" && soundEnabled) unlockSound();
    else typingSound.current?.stop();
  }

  function selectKotlinExample(value: string) {
    const next = value === "extensions" ? "extensions" : "minimal";
    if (next === activeKotlinExample.current) return;
    if (editor.current) {
      kotlinDrafts.current[activeKotlinExample.current] = editor.current.getCode();
      editor.current.codemirror.setValue(kotlinDrafts.current[next]);
      editor.current.codemirror.clearHistory();
    }
    activeKotlinExample.current = next;
    setKotlinSelection(next);
    setStatus("");
    setCopied(undefined);
  }

  function selectTerminalExample(value: string) {
    setTerminalSelection(value);
    setTerminalRunning(false);
    setStatus("");
    setCopied(undefined);
    typingSound.current?.stop();
  }

  function toggleSound() {
    if (soundEnabled) typingSound.current?.stop();
    else unlockSound();
    setSoundEnabled(!soundEnabled);
  }

  function playTerminalSound(event: AnimationEvent) {
    if (!soundEnabled || document.hidden || !(event.target instanceof HTMLElement)) return;
    const target = event.target;
    if (event.animationName === "terminal-type") {
      const timing = target.getAnimations()[0]?.effect?.getComputedTiming();
      typingSound.current?.playLine(Number(timing?.duration), target.textContent?.length ?? 0);
    } else if (event.animationName === "terminal-reveal" && target.classList.contains("terminal-client-result")) {
      typingSound.current?.playSuccess();
    }
  }

  async function copy(source: string, label: string) {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(label);
      setStatus("Copied!");
    } catch {
      setCopied(undefined);
      setStatus("Select the code to copy it.");
    }
  }

  function kotlinSource() {
    return editor.current?.getCode() ?? kotlinDrafts.current[activeKotlinExample.current];
  }

  function deployExample() {
    try {
      const id = crypto.randomUUID();
      const source = kotlinSource();
      sessionStorage.setItem(previewIntentKey, JSON.stringify({ id, source }));
      location.assign(`${playground.href}?deploy=${id}`);
    } catch {
      setStatus("The browser could not save the preview draft.");
    }
  }

  function copyButton(readSource: () => string, label: string) {
    return (
      <Button type="button" variant="ghost" size="icon" className="console-copy" onClick={() => copy(readSource(), label)} aria-label={label}>
        {copied === label ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
      </Button>
    );
  }

  return (
    <div className="hero-console" data-example={example}>
      <Tabs className="gap-0" value={example} onValueChange={selectExample}>
        <div className="console-bar">
          <TabsList className="gap-1 bg-black/20 p-1" aria-label="Server examples">
            <TabsTrigger value="kotlin" className={exampleTabClass}><Code2 aria-hidden="true" className="size-3.5" /> Kotlin</TabsTrigger>
            <TabsTrigger value="shell" className={exampleTabClass}><Terminal aria-hidden="true" className="size-3.5" /> Terminal</TabsTrigger>
          </TabsList>
          {example === "shell"
            ? selectedTerminalExample && copyButton(() => selectedTerminalExample.serverCommand, "Copy server command")
            : copyButton(kotlinSource, "Copy example")}
        </div>
        <TabsContent value="kotlin" forceMount className="data-[state=inactive]:hidden">
          <Tabs className="gap-0" value={kotlinSelection} onValueChange={selectKotlinExample}>
            <div className="console-bar">
              <TabsList className="gap-1 bg-black/20 p-1" aria-label="Kotlin examples">
                <TabsTrigger value="minimal" className={exampleTabClass}>Minimal</TabsTrigger>
                <TabsTrigger value="extensions" className={exampleTabClass}>Extensions</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value={kotlinSelection}>
              <pre className="console-code hero-kotlin-source" hidden={editorReady} tabIndex={0} aria-label="Kotlin example"><code>{kotlinExamples[kotlinSelection]}</code></pre>
              <div ref={host} className="console-code kotlin-editor hero-kotlin-editor" hidden={!editorReady} />
            </TabsContent>
          </Tabs>
        </TabsContent>
        <TabsContent value="shell">
          <Tabs className="gap-0" value={terminalSelection} onValueChange={selectTerminalExample}>
            <div className="console-bar">
              <TabsList className="gap-1 bg-black/20 p-1" aria-label="Terminal examples">
                {terminalExamples.map(demo => (
                  <TabsTrigger key={demo.id} value={demo.id} className={exampleTabClass}>{demo.label}</TabsTrigger>
                ))}
              </TabsList>
            </div>
            {terminalExamples.map(demo => (
              <TabsContent key={demo.id} value={demo.id} className={demo.id === "app" ? "terminal-split terminal-app" : "terminal-split"} onAnimationStart={playTerminalSound}>
                {demo.id === terminalSelection && terminalRunning ? (
                  <Suspense fallback={<p className="browser-terminal-status" role="status">Loading terminal…</p>}>
                    <BrowserTerminal example={demo} />
                  </Suspense>
                ) : <>
                  <section className="terminal-pane" aria-labelledby={`terminal-${demo.id}-server`}>
                    <header><h2 id={`terminal-${demo.id}-server`}>Server</h2></header>
                    <TerminalCommand command={demo.serverCommand} label="Server command" />
                    {demo.id === "folder" && (
                      <div className="terminal-result">
                        <span>Example file</span>
                        <code>public/{demo.file}</code>
                      </div>
                    )}
                  </section>
                  <section className="terminal-pane" aria-labelledby={`terminal-${demo.id}-client`}>
                    <header><h2 id={`terminal-${demo.id}-client`}>Client</h2></header>
                    <TerminalCommand command={demo.curlCommand} label="Client command" className="terminal-client-code" />
                    <div className="terminal-result terminal-client-result">
                      <span>Response body</span>
                      <code className="terminal-ok">{demo.body}</code>
                    </div>
                  </section>
                </>}
                <p className="terminal-note">{demo.note}</p>
              </TabsContent>
            ))}
          </Tabs>
        </TabsContent>
        <div className="console-foot">
          {example === "shell" ? <a className="terminal-doc-link" href="/docs/cli/">CLI documentation <span aria-hidden="true">↗</span></a> : (
            <div className="console-http-example">
              <span className="console-request">GET <code>/health</code></span>
              <Badge variant="outline" className="console-response border-[#8ee5ae42] bg-[#8ee5ae0d]" aria-label="Example response 200 OK"><i aria-hidden="true" />200 OK</Badge>
            </div>
          )}
          <span role="status" className="console-feedback">{status || (example === "kotlin" && editorUnavailable ? "The Kotlin editor is temporarily unavailable." : "")}</span>
          {example === "shell" ? <>
            {selectedTerminalExample && (
              <Button type="button" size="sm" className="ml-auto" onClick={() => {
                typingSound.current?.stop();
                setTerminalRunning(running => !running);
              }}>{terminalRunning ? "Stop" : "Run in browser"}</Button>
            )}
            {selectedTerminalExample && (
              <Button type="button" variant="ghost" size="icon" className="console-copy terminal-sound-toggle"
                aria-label="Terminal sound" aria-pressed={soundEnabled} title={soundEnabled ? "Mute terminal sound" : "Enable terminal sound"} onClick={toggleSound}>
                {soundEnabled ? <Volume2 aria-hidden="true" className="size-4" /> : <VolumeX aria-hidden="true" className="size-4" />}
              </Button>
            )}
          </> : <Button type="button" size="sm" className="ml-auto" onClick={deployExample}>Deploy preview</Button>}
        </div>
      </Tabs>
    </div>
  );
}
