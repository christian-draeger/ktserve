"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Command as CommandPrimitive } from "cmdk";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function CommandDialog({ children, ...props }: React.ComponentProps<typeof Dialog.Root>) {
  return (
    <Dialog.Root {...props}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#070610]/75 backdrop-blur-sm" />
        <Dialog.Content className="search-dialog fixed inset-x-4 top-[min(18dvh,150px)] z-50 mx-auto max-w-xl overflow-hidden rounded-2xl border border-primary/25 bg-card shadow-2xl focus:outline-none">
          <Dialog.Title className="sr-only">Search documentation</Dialog.Title>
          <Dialog.Description className="sr-only">Search ktServe guides and sections by title or keyword.</Dialog.Description>
          <CommandPrimitive className="flex w-full flex-col">{children}</CommandPrimitive>
          <Dialog.Close aria-label="Close search" className="absolute right-3 top-3 rounded-lg p-2 text-muted-foreground hover:bg-accent">
            <X className="size-4" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function CommandInput(props: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div className="flex h-14 items-center gap-3 border-b px-4 pr-14">
      <Search aria-hidden="true" className="size-4 shrink-0 text-primary" />
      <CommandPrimitive.Input className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" {...props} />
    </div>
  );
}

export const CommandList = CommandPrimitive.List;
export const CommandEmpty = CommandPrimitive.Empty;

export function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return <CommandPrimitive.Item className={cn(
    "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 aria-selected:bg-accent",
    className,
  )} {...props} />;
}
