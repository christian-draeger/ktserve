"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type MouseEvent, useEffect, useRef } from "react";

import type { Guide } from "../../lib/navigation";

function jumpToFragment(container: HTMLElement | null, hash: string) {
  const target = document.getElementById(hash);
  if (!target || !container?.contains(target)) return;

  for (let element = target.parentElement; element && element !== container; element = element.parentElement) {
    if (element instanceof HTMLDetailsElement) element.open = true;
  }
  if (hash === "direct-https") {
    const directory = container.querySelector<HTMLDetailsElement>("#cli-directory");
    if (directory) directory.open = true;
  }
  target.scrollIntoView({ block: "start" });
}

export function GuideToc({ guide }: { guide: Guide }) {
  return (
    <nav className="docs-toc" aria-label="On this page">
      <p>On this page</p>
      <ul>
        {guide.sections.map(({ id, title }) => (
          <li key={id}>
            <Link
              href={`${guide.href}#${id}`}
              onNavigate={() => jumpToFragment(document.querySelector(".docs-prose"), id)}
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function GuideBody({ cli, html }: { cli: boolean; html: string }) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const copyStatus = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const body = root.current;
    if (!body) return;
    const handleHash = () => jumpToFragment(body, window.location.hash.slice(1));
    const initialJump = requestAnimationFrame(handleHash);
    window.addEventListener("hashchange", handleHash);
    window.addEventListener("popstate", handleHash);
    body.querySelectorAll<HTMLButtonElement>(".guide-code-copy").forEach((button) => {
      button.hidden = false;
    });

    let script: HTMLScriptElement | undefined;
    if (cli) {
      script = document.createElement("script");
      script.src = "/cli-preview.js";
      document.head.append(script);
    }
    return () => {
      cancelAnimationFrame(initialJump);
      window.removeEventListener("hashchange", handleHash);
      window.removeEventListener("popstate", handleHash);
      script?.remove();
    };
  }, [cli]);

  async function handleClick(event: MouseEvent<HTMLDivElement>) {
    if (!(event.target instanceof Element)) return;
    const copyButton = event.target.closest<HTMLButtonElement>(".guide-code-copy");
    const code = copyButton?.closest(".code-window")?.querySelector("pre code");

    if (copyButton && code) {
      const status = copyStatus.current;
      if (status) status.textContent = "";
      try {
        await navigator.clipboard.writeText(code.textContent ?? "");
        copyButton.textContent = "Copied";
        if (status) status.textContent = "Code copied to clipboard.";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        copyButton.textContent = "Selected";
        if (status) status.textContent = "Code selected. Copy it with your keyboard.";
      }
      window.setTimeout(() => { copyButton.textContent = "Copy"; }, 1600);
      return;
    }

    const anchor = event.target.closest<HTMLAnchorElement>("a");
    const href = anchor?.getAttribute("href");
    const plainClick = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    const isGuideLink = href?.startsWith("/docs/") || href?.startsWith("#");
    if (!event.defaultPrevented && plainClick && href && isGuideLink && !anchor?.target) {
      event.preventDefault();
      if (href.startsWith("#")) jumpToFragment(root.current, href.slice(1));
      router.push(href);
    }
  }

  return (
    <div className="docs-body">
      <div
        className="docs-prose"
        ref={root}
        onClick={handleClick}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <p className="docs-copy-status" ref={copyStatus} role="status" />
    </div>
  );
}
