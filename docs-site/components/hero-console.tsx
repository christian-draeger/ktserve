"use client";

import { useState, type MouseEvent } from "react";
import { Check, Code2, Copy, Terminal } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const kotlin = `import codes.draeger.ktserve.*

fun main() = serve(port = 8080) {
    get("/health") { text("ok") }
}`;
const shell = `./ktserve run - <<<'get("/health") { text("ok") }'`;

export function HeroConsole() {
  const [example, setExample] = useState("kotlin");
  const [status, setStatus] = useState("");

  function moveLight(event: MouseEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--beam-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--beam-y", `${event.clientY - bounds.top}px`);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(example === "kotlin" ? kotlin : shell);
      setStatus("Copied!");
    } catch {
      setStatus("Select the code to copy it.");
    }
  }

  return (
    <div className="hero-console" onMouseMove={moveLight}>
      <Tabs value={example} onValueChange={value => { setExample(value); setStatus(""); }}>
        <div className="console-bar">
          <TabsList aria-label="Server examples">
            <TabsTrigger value="kotlin"><Code2 aria-hidden="true" className="size-3.5" /> Kotlin</TabsTrigger>
            <TabsTrigger value="shell"><Terminal aria-hidden="true" className="size-3.5" /> Terminal</TabsTrigger>
          </TabsList>
          <button type="button" className="console-copy" onClick={copy} aria-label="Copy example">
            {status === "Copied!" ? <Check className="size-4" /> : <Copy className="size-4" />}
          </button>
        </div>
        <TabsContent value="kotlin">
          <pre className="console-code" tabIndex={0} aria-label="Kotlin example"><code><span className="token-keyword">import</span> codes.draeger.ktserve.*{"\n\n"}<span className="token-keyword">fun</span> <span className="token-call">main</span>() = <span className="token-call">serve</span>(port = <span className="token-number">8080</span>) {"{"}{"\n"}{"    "}<span className="token-call">get</span>(<span className="token-string">"/health"</span>) {"{ "}<span className="token-call">text</span>(<span className="token-string">"ok"</span>){" }"}{"\n}"}</code></pre>
        </TabsContent>
        <TabsContent value="shell">
          <pre className="console-code" tabIndex={0} aria-label="Terminal example"><code><span className="token-keyword">./ktserve</span> run - &lt;&lt;&lt;<span className="token-string">'get("/health") {"{ text(\"ok\") }"}'</span></code></pre>
        </TabsContent>
        <div className="console-foot">
          <span className="console-request">GET <code>/health</code></span>
          <span role="status" className="console-feedback">{status}</span>
          <span className="console-response" aria-label="Example response 200 OK"><i aria-hidden="true" />200 OK</span>
        </div>
      </Tabs>
    </div>
  );
}
