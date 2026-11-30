"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CommandDialog, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { docSearchItems } from "@/lib/navigation";

export function DocsSearch() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      if (!event.repeat && event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen(value => !value);
      }
    };
    window.addEventListener("keydown", toggle);
    return () => window.removeEventListener("keydown", toggle);
  }, []);

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Search documentation"
      description="Search ktServe guides and sections by title or keyword."
      className="search-dialog top-[min(18dvh,150px)] translate-y-0 rounded-2xl border-primary/25 bg-card shadow-2xl sm:max-w-xl"
      trigger={
        <Button type="button" variant="outline" className="search-trigger" aria-label="Search docs" aria-keyshortcuts="Control+K Meta+K">
          <Search aria-hidden="true" />
          <span>Search docs</span>
          <kbd className="ml-auto rounded border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground">⌘ K</kbd>
        </Button>
      }
    >
      <CommandInput className="min-w-0 text-base" placeholder="Search guides and examples…" aria-label="Search guides and examples" />
      <CommandList className="max-h-[min(55dvh,390px)] p-2">
        <CommandEmpty className="p-5 text-center text-sm text-muted-foreground">No guides match your search.</CommandEmpty>
        {docSearchItems.map(item => (
          <CommandItem className="cursor-pointer gap-3 rounded-lg" key={item.href} value={item.href} keywords={[item.title, item.description]} onSelect={() => {
            setOpen(false);
            router.push(item.href);
          }}>
            <BookOpen aria-hidden="true" className="size-4 shrink-0 text-primary" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{item.title}</span>
              <span className="block text-xs text-muted-foreground">{item.description}</span>
            </span>
          </CommandItem>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
