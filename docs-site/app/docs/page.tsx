import type { Metadata } from "next";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { guides, ktServeStory } from "../../lib/navigation";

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
        {[...guides, ktServeStory].map(({ href, title, description }) => (
          <Link className="block rounded-[.8rem]" key={href} href={href}>
            <Card className="docs-guide-card h-full shadow-none">
              <CardContent className="p-0">
                <h2>{title}</h2>
                <p>{description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
