import type { ReactNode } from "react";
import { GuideNavigation } from "./guide-navigation";
import "./docs.css";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="docs-shell">
      <GuideNavigation />
      <main className="docs-main" id="main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
