"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitFork } from "lucide-react";
import { DocsSearch } from "@/components/docs-search";

const links = [
  ["Docs", "/docs/"],
  ["Extensions", "/docs/extensions/"],
  ["Architecture", "/docs/architecture/"],
] as const;

export function Brand() {
  return (
    <Link href="/" className="brand focus-visible:rounded-md" aria-label="ktServe home">
      <span className="brand-mark" aria-hidden="true" />
      <span>ktServe</span>
    </Link>
  );
}

export function SiteHeader() {
  const path = usePathname();
  const current = links.slice(1).some(([, href]) => path.startsWith(href))
    ? path
    : path.startsWith("/docs/") ? "/docs/" : path;

  return (
    <header className="site-header">
      <div className="site-wrap header-inner">
        <Brand />
        <nav className="site-nav" aria-label="Main navigation">
          {links.map(([label, href]) => <Link key={href} href={href} aria-current={current === href ? "page" : undefined}>{label}</Link>)}
          <a href="/benchmarks.html">Benchmarks</a>
        </nav>
        <div className="header-tools">
          <DocsSearch />
          <a className="github-link" href="https://github.com/christian-draeger/ktserve" aria-label="GitHub repository"><GitFork aria-hidden="true" className="size-[18px]" /></a>
        </div>
      </div>
    </header>
  );
}
