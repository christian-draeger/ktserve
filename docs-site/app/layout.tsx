import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Brand, SiteHeader } from "@/components/site-header";
import { playground } from "@/lib/playground";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ktServe — HTTP serving, built in Kotlin", template: "%s | ktServe" },
  description: "Build HTTP services on Kotlin/Native and the JVM with ktServe.",
  icons: { icon: "/mark.svg" },
};

export const viewport: Viewport = { themeColor: "#090a12", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body>
        <Link className="skip-link" href="#main-content">Skip to content</Link>
        <SiteHeader />
        {children}
        <footer className="site-footer">
          <div className="site-wrap footer-inner">
            <Brand />
            <nav aria-label="Footer navigation">
              <Link href="/docs/">Documentation</Link>
              <Link href={playground.href}>{playground.title}</Link>
              <a href="/benchmarks.html">Benchmark lab</a>
              <a href="https://github.com/christian-draeger/ktserve">GitHub</a>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
