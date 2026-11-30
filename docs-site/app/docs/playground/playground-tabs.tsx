"use client";

import { ExternalLink } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { playgroundModes, type PlaygroundMode } from "@/lib/playground";
import { PreviewPanel } from "./preview-panel";

export function PlaygroundLink({ mode }: { mode: PlaygroundMode }) {
  const isPreview = mode.id === "preview";

  return (
    <Button asChild variant={isPreview ? "default" : "outline"}>
      <a href={mode.url} target="_blank" rel="noopener noreferrer">
        <ExternalLink aria-hidden="true" />
        {isPreview ? "Open live preview editor" : `Open ${mode.title} in a new tab`}
      </a>
    </Button>
  );
}

export function PlaygroundTabs() {
  const mode = useSearchParams().get("mode");
  const initial = playgroundModes.find(entry => entry.id === mode) ?? playgroundModes[0];

  return <PlaygroundPanels key={initial.id} initial={initial} />;
}

function PlaygroundPanels({ initial }: { initial: PlaygroundMode }) {
  const [visited, setVisited] = useState<string[]>([initial.id]);

  return (
    <Tabs
      defaultValue={initial.id}
      activationMode="manual"
      onValueChange={id => setVisited(current => current.includes(id) ? current : [...current, id])}
      className="gap-4"
    >
      <TabsList aria-label="Playground mode" className="grid h-auto w-full max-w-md grid-cols-3">
        {playgroundModes.map(mode => (
          <TabsTrigger key={mode.id} value={mode.id} className="min-h-8 px-1.5 text-xs sm:text-sm">
            {mode.title}
          </TabsTrigger>
        ))}
      </TabsList>
      {playgroundModes.map(mode => (
        <TabsContent key={mode.id} forceMount value={mode.id} className="min-w-0 data-[state=inactive]:hidden">
          <Card>
            <CardHeader className="px-3 sm:px-6">
              <CardTitle>{mode.title}</CardTitle>
              <CardDescription>{mode.description}</CardDescription>
            </CardHeader>
            <CardContent className="grid justify-items-start gap-4 px-3 sm:px-6">
              {mode.id === "preview" ? visited.includes(mode.id) && <PreviewPanel /> : <PlaygroundLink mode={mode} />}
              {mode.id !== "preview" && visited.includes(mode.id) && (
                <iframe
                  title={`${mode.title} editor`}
                  src={mode.url}
                  sandbox="allow-scripts allow-same-origin"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="block h-[min(44rem,74dvh)] min-h-[28rem] w-full rounded-lg border bg-white"
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      ))}
    </Tabs>
  );
}
