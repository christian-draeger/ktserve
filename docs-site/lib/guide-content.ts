import { load } from "cheerio";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { docsHref, type Guide } from "./navigation";
import { playgroundHref, playgroundModes } from "./playground";

const sources: Record<Guide["slug"], { file: string; selector: string }> = {
  kotlin: { file: "docs.html", selector: "#standalone" },
  cli: { file: "docs.html", selector: "#static-files" },
  extensions: { file: "extensions.html", selector: "main > *" },
  integrations: { file: "docs.html", selector: "#integrations" },
  deployment: { file: "docs.html", selector: "#deploy" },
  architecture: { file: "architecture.html", selector: "#architecture" },
};

const legacyDocsFragments: Record<string, string> = {
  standalone: "kotlin",
  "standalone-title": "kotlin",
  "static-files": "cli",
  "static-files-title": "cli",
  "direct-https": "cli",
  "cli-install": "cli",
  "cli-run": "cli",
  "cli-test": "cli",
  "cli-kotlin": "cli",
  "cli-kotlin-title": "cli",
  "cli-typed": "cli",
  "cli-directory": "cli",
  integrations: "integrations",
  "integrations-title": "integrations",
  deploy: "deployment",
  "deploy-title": "deployment",
};

const newHeadingIds = {
  kotlin: ["gradle", "json-route"],
  integrations: ["ktor", "webflux"],
  deployment: ["native-download", "server-limits"],
};

export function getGuideContent(guide: Guide) {
  const { file, selector } = sources[guide.slug];
  const source = readFileSync(resolve(process.cwd(), "..", "dashboard", file), "utf8");
  const document = load(source);
  const extracted = document(selector);
  if (!extracted.length) throw new Error(`Missing guide content for ${guide.slug}`);

  const $ = load(extracted.toString(), null, false);
  $("h1").each((_, heading) => {
    const id = $(heading).attr("id");
    const replacement = $("<h2>");
    if (id) replacement.attr("id", id);
    replacement.append($(heading).contents());
    $(heading).replaceWith(replacement);
  });

  if (guide.slug in newHeadingIds) {
    const ids = newHeadingIds[guide.slug as keyof typeof newHeadingIds];
    $("h3").each((index, heading) => {
      if (ids[index]) $(heading).attr("id", ids[index]);
    });
  }

  $('a[href^="./"]').each((_, anchor) => {
    const href = $(anchor).attr("href")!;
    const [path, fragment] = href.slice(2).split("#");
    const hash = fragment ? `#${fragment}` : "";
    const docSlug = fragment && legacyDocsFragments[fragment];
    const routes: Record<string, string> = {
      "index.html": "/",
      "docs.html": docSlug ? `${docsHref}${docSlug}/` : docsHref,
      "extensions.html": `${docsHref}extensions/`,
      "architecture.html": `${docsHref}architecture/`,
      "benchmarks.html": "/benchmarks.html",
    };
    if (routes[path]) $(anchor).attr("href", routes[path] + hash);
  });

  for (const mode of playgroundModes) {
    $(`a[href="${mode.url}"]`).attr("href", playgroundHref(mode.id));
  }

  $(".code-window:has(pre code)").each((_, window) => {
    const block = $(window);
    const pre = block.find("pre").attr("tabindex", "0");
    if (pre.find("#cli-install-command").length) return;
    const label = pre.attr("aria-label") || block.find(".code-window-title").text().trim();
    const button = $('<button type="button" class="guide-code-copy" hidden>Copy</button>');
    button.attr("aria-label", label ? `Copy: ${label}` : "Copy code");
    block.prepend(button);
  });

  for (const section of guide.sections) {
    if (!$("[id]").toArray().some((element) => $(element).attr("id") === section.id)) {
      throw new Error(`Missing #${section.id} in the ${guide.slug} guide`);
    }
  }

  return $.html();
}
