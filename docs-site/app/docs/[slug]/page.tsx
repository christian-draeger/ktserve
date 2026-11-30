import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getGuideContent } from "../../../lib/guide-content";
import { docsHref, guides } from "../../../lib/navigation";
import { GuideBody, GuideToc } from "../guide-body";

type GuidePageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return guides.map(({ slug }) => ({ slug }));
}

async function selectGuide(params: GuidePageProps["params"]) {
  const { slug } = await params;
  const guide = guides.find((entry) => entry.slug === slug);
  if (!guide) notFound();
  return guide;
}

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const guide = await selectGuide(params);
  return { title: guide.title, description: guide.description };
}

export default async function GuidePage({ params }: GuidePageProps) {
  const guide = await selectGuide(params);
  const index = guides.indexOf(guide);
  const previous = guides[index - 1];
  const next = guides[index + 1];

  return (
    <div className="docs-guide-layout">
      <header className="docs-heading">
        <nav className="docs-breadcrumb" aria-label="Breadcrumb">
          <Link href={docsHref}>Documentation</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{guide.title}</span>
        </nav>
        <h1>{guide.title}</h1>
        <p>{guide.description}</p>
      </header>
      <GuideToc guide={guide} />
      <GuideBody key={guide.slug} cli={guide.slug === "cli"} html={getGuideContent(guide)} />
      <nav className="docs-pagination" aria-label="Adjacent guides">
        {previous && <Link href={previous.href}><span>Previous</span>{previous.title}</Link>}
        {next && <Link href={next.href}><span>Next</span>{next.title}</Link>}
      </nav>
    </div>
  );
}
