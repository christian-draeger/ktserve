import type { Metadata } from "next";
import { playground } from "@/lib/playground";
import { PreviewPanel } from "./preview-panel";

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
      <PreviewPanel />
    </div>
  );
}
