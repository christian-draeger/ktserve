import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="site-wrap py-24">
      <h1 className="mb-4 text-4xl font-bold">Page not found</h1>
      <p className="mb-8 text-muted-foreground">Browse the guides to find what you were looking for.</p>
      <Button asChild><Link href="/docs/">Open docs</Link></Button>
    </main>
  );
}
