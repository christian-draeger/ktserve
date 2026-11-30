"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Check, Code2, Copy, Terminal } from "lucide-react";
import type { KotlinEditor } from "kotlin-playground";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { mountKotlinEditor } from "@/lib/kotlin-editor";

const kotlin = `import codes.draeger.ktserve.*

fun main() = serve(port = 8080) {
    get("/health") { text("ok") }
}`;
const shell = `./ktserve run - <<<'get("/health") { text("ok") }'`;

const exampleTabClass = "h-7 px-2.5 text-xs text-muted-foreground data-[state=active]:bg-accent dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-accent";

export function HeroConsole() {
  const [example, setExample] = useState("kotlin");
  const [status, setStatus] = useState("");
  const [editorReady, setEditorReady] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<KotlinEditor>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const abort = new AbortController();
    mountKotlinEditor(element, kotlin, abort.signal, instance => {
      editor.current = instance;
      setEditorReady(true);
    }, { label: "Kotlin example editor" }).catch(() => {
      if (!abort.signal.aborted) setStatus("The Kotlin editor is temporarily unavailable.");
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

  function moveLight(event: MouseEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--beam-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--beam-y", `${event.clientY - bounds.top}px`);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(example === "kotlin" ? editor.current?.getCode() ?? kotlin : shell);
      setStatus("Copied!");
    } catch {
      setStatus("Select the code to copy it.");
    }
  }

  return (
    <div className="hero-console" onMouseMove={moveLight}>
      <Tabs className="gap-0" value={example} onValueChange={value => { setExample(value); setStatus(""); }}>
        <div className="console-bar">
          <TabsList className="gap-1 bg-black/20 p-1" aria-label="Server examples">
            <TabsTrigger value="kotlin" className={exampleTabClass}><Code2 aria-hidden="true" className="size-3.5" /> Kotlin</TabsTrigger>
            <TabsTrigger value="shell" className={exampleTabClass}><Terminal aria-hidden="true" className="size-3.5" /> Terminal</TabsTrigger>
          </TabsList>
          <Button type="button" variant="ghost" size="icon" className="console-copy" onClick={copy} aria-label="Copy example">
            {status === "Copied!" ? <Check className="size-4" /> : <Copy className="size-4" />}
          </Button>
        </div>
        <TabsContent value="kotlin" forceMount className="data-[state=inactive]:hidden">
          <pre className="console-code" hidden={editorReady} tabIndex={0} aria-label="Kotlin example"><code><span className="token-keyword">import</span> codes.draeger.ktserve.*{"\n\n"}<span className="token-keyword">fun</span> <span className="token-call">main</span>() = <span className="token-call">serve</span>(port = <span className="token-number">8080</span>) {"{"}{"\n"}{"    "}<span className="token-call">get</span>(<span className="token-string">"/health"</span>) {"{ "}<span className="token-call">text</span>(<span className="token-string">"ok"</span>){" }"}{"\n}"}</code></pre>
          <div ref={host} className="console-code kotlin-editor hero-kotlin-editor" hidden={!editorReady} />
        </TabsContent>
        <TabsContent value="shell">
          <pre className="console-code" tabIndex={0} aria-label="Terminal example"><code><span className="token-keyword">./ktserve</span> run - &lt;&lt;&lt;<span className="token-string">'get("/health") {"{ text(\"ok\") }"}'</span></code></pre>
        </TabsContent>
        <div className="console-foot">
          <span className="console-request">GET <code>/health</code></span>
          <span role="status" className="console-feedback">{status}</span>
          <Badge variant="outline" className="console-response border-[#8ee5ae42] bg-[#8ee5ae0d]" aria-label="Example response 200 OK"><i aria-hidden="true" />200 OK</Badge>
        </div>
      </Tabs>
    </div>
  );
}
