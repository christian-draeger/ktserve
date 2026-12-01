import type { KotlinCodeMirror, KotlinHintOptions, KotlinHints } from "kotlin-playground";

export function groupKotlinCompletions(editor: KotlinCodeMirror, signal: AbortSignal) {
  const showHint = editor.showHint.bind(editor);
  editor.showHint = (options) => {
    // Kotlin Playground also calls showHint(editor) for its Ctrl+Space shortcut.
    const settings = options && !("getOption" in options) ? options : undefined;
    const provider = settings?.hint ?? editor.getOption("hintOptions")?.hint;
    if (!provider?.async) return showHint(settings);

    let expanded = false;
    let cached: KotlinHints | undefined;
    const grouped: NonNullable<KotlinHintOptions["hint"]> = (mirror, done, currentOptions) => {
      function present(data: KotlinHints | null) {
        if (!data) return done(data);
        const primary: KotlinHints["list"] = [];
        const other: KotlinHints["list"] = [];
        for (const item of data.list) {
          const importPath = typeof item === "string" ? undefined : item.completion?.import;
          if (importPath && !importPath.startsWith("codes.draeger.ktserve.")) other.push(item);
          else primary.push(item);
        }
        if (!other.length) return done(data);

        const toggle = {
          className: expanded ? "ktserve-other-hints ktserve-other-hints-expanded" : "ktserve-other-hints",
          displayText: `${expanded ? "Hide" : "Show"} other imports (${other.length})`,
          hint() {
            expanded = !expanded;
            cached = { ...data, selectedHint: primary.length + (expanded ? 1 : 0) };
            mirror.focus();
            showHint(groupedOptions);
          },
        };
        done({ ...data, list: [...primary, toggle, ...(expanded ? other : [])] });
      }

      if (cached) {
        const data = cached;
        cached = undefined;
        present(data);
      } else {
        provider(mirror, present, currentOptions);
      }
    };
    grouped.async = true;
    grouped.supportsSelection = provider.supportsSelection;
    const groupedOptions = { ...settings, completeSingle: false, hint: grouped };
    showHint(groupedOptions);
  };
  signal.addEventListener("abort", () => editor.closeHint(), { once: true });
}
