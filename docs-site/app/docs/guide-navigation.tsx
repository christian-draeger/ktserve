"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { docsHref, guides, ktServeStory } from "../../lib/navigation";
import { playground } from "@/lib/playground";

export function GuideNavigation() {
  const pathname = usePathname();
  const mobile = useRef<HTMLDetailsElement>(null);
  const links = [{ href: docsHref, title: "Overview" }, ...guides, playground, ktServeStory];
  const current = (href: string) => pathname.replace(/\/$/, "") === href.replace(/\/$/, "");

  useEffect(() => {
    if (mobile.current) mobile.current.open = false;
  }, [pathname]);

  function renderLinks() {
    return links.map(({ title, href }) => (
      <Link key={href} href={href} aria-current={current(href) ? "page" : undefined}>
        {title}
      </Link>
    ));
  }

  return (
    <aside className="docs-sidebar">
      <nav className="docs-sidenav" aria-label="Documentation">
        <p className="docs-sidebar-title">Documentation</p>
        {renderLinks()}
      </nav>
      <details className="docs-mobile-nav" ref={mobile}>
        <summary>Documentation</summary>
        <nav aria-label="Documentation">{renderLinks()}</nav>
      </details>
    </aside>
  );
}
