import type { KotlinEditor } from "kotlin-playground";
import { groupKotlinCompletions } from "./kotlin-completions";

export async function mountKotlinEditor(
  container: HTMLElement,
  source: string,
  signal: AbortSignal,
  onReady: (editor: KotlinEditor) => void,
  { label, lineNumbers = false }: { label: string; lineNumbers?: boolean },
) {
  const server = location.origin + "/api/preview-compiler";
  const [module, response] = await Promise.all([
    import("kotlin-playground"),
    fetch(server + "/versions", { cache: "no-store", signal }),
  ]);
  if (!response.ok) throw new Error("The Kotlin compiler is unavailable.");
  const versions: Array<{ version: string }> = await response.json();
  if (signal.aborted) return;
  const version = versions[0]?.version;
  if (!version) throw new Error("The compiler version is unavailable.");

  const node = document.createElement("code");
  node.setAttribute("theme", "darcula");
  node.setAttribute("data-autocomplete", "true");
  node.setAttribute("highlight-on-fly", "true");
  node.setAttribute("data-crosslink", "disabled");
  node.setAttribute("lines", String(lineNumbers));
  node.textContent = source;
  container.append(node);
  await module.default(node, {
    server,
    version,
    getInstance(editor) {
      if (signal.aborted) return;
      editor.execute = () => {};
      onReady(editor);
      requestAnimationFrame(() => {
        if (signal.aborted) return;
        container.querySelector(".CodeMirror textarea")?.setAttribute("aria-label", label);
        groupKotlinCompletions(editor.codemirror, signal);
      });
    },
  });
}
