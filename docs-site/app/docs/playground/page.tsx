import type { Metadata } from "next";
import { Suspense } from "react";
import { playground, playgroundModes } from "@/lib/playground";
import { PlaygroundLink, PlaygroundTabs } from "./playground-tabs";

export const metadata: Metadata = {
  title: playground.title,
  description: playground.description,
};

export default function PlaygroundPage() {
  return (
    <div className="max-w-5xl">
      <header className="docs-heading">
        <h1>{playground.title}</h1>
        <p>{playground.description}</p>
      </header>
      <Suspense fallback={<div className="flex flex-wrap gap-2">
        {playgroundModes.map(mode => <PlaygroundLink key={mode.id} mode={mode} />)}
      </div>}>
        <PlaygroundTabs />
      </Suspense>
    </div>
  );
}
