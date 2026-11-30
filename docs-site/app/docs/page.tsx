import type { Metadata } from "next";
import Link from "next/link";

import { guides } from "../../lib/navigation";

export const metadata: Metadata = {
  title: "Documentation",
  description: "Get started with ktServe. Find Kotlin, CLI, extension, integration and deployment guides.",
};

export default function DocsOverview() {
  return (
    <div className="docs-overview">
      <header className="docs-heading">
        <h1 id="docs-title">Get started with ktServe</h1>
        <p>Build a standalone HTTP service, publish a directory, or run your existing Kotlin application on ktServe.</p>
      </header>
      <div className="docs-guide-grid">
        {guides.map(({ href, title, description }) => (
          <Link className="docs-guide-card" key={href} href={href}>
            <h2>{title}</h2>
            <p>{description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
