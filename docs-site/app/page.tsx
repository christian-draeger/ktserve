import Link from "next/link";
import { Activity, BookOpen, Box, Cable, Code2, Layers3, Terminal } from "lucide-react";
import { HeroConsole } from "@/components/hero-console";
import { Button } from "@/components/ui/button";

const entryPoints = [
  {
    title: "Build an HTTP API",
    description: "Start with a route, return JSON, and run your app on Kotlin/Native or the JVM.",
    href: "/docs/kotlin/",
    icon: Code2,
  },
  {
    title: "Serve from the terminal",
    description: "Serve a directory, return JSON from stdin, or run a Kotlin file with the CLI.",
    href: "/docs/cli/",
    icon: Terminal,
  },
  {
    title: "Keep your framework",
    description: "Use ktServe as a Ktor engine or plug it into Spring Boot WebFlux.",
    href: "/docs/integrations/",
    icon: Cable,
  },
];

export default function Home() {
  return (
    <main id="main-content" tabIndex={-1}>
      <section className="landing-hero" aria-labelledby="hero-title">
        <div className="hero-art" aria-hidden="true" />
        <div className="hero-gridlines" aria-hidden="true" />
        <div className="site-wrap hero-inner">
          <div className="hero-copy">
            <p className="hero-kicker"><span aria-hidden="true" /> Kotlin/Native + JVM</p>
            <h1 id="hero-title">HTTP serving,<br /><em>built in Kotlin.</em></h1>
            <p className="hero-description">Build HTTP services with a compact Kotlin routing API. Run ktServe on its own or use it with Ktor and Spring Boot WebFlux.</p>
            <div className="hero-actions">
              <Button asChild size="lg"><Link href="/docs/kotlin/"><BookOpen aria-hidden="true" /> Get started</Link></Button>
              <Button asChild size="lg" variant="outline"><a href="/benchmarks.html"><Activity aria-hidden="true" /> Explore benchmarks</a></Button>
            </div>
          </div>
          <HeroConsole />
        </div>
      </section>

      <section className="site-wrap entry-section" aria-labelledby="entry-title">
        <h2 id="entry-title">What are you building?</h2>
        <div className="entry-grid">
          {entryPoints.map(({ title, description, href, icon: Icon }) => (
            <Link className="entry-card" key={href} href={href}>
              <span className="entry-icon"><Icon aria-hidden="true" className="size-5" /></span>
              <h3>{title}</h3>
              <p>{description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="site-wrap capability-section" aria-label="Explore ktServe">
        <div className="capability-panel">
          <Layers3 aria-hidden="true" className="size-6 text-primary" />
          <h2>A core you can extend.</h2>
          <p>Add request validation, OpenAPI, CORS, access logs, bearer parsing, or OpenTelemetry through separate modules.</p>
          <Button asChild variant="outline"><Link href="/docs/extensions/">Explore extensions</Link></Button>
        </div>
        <div className="capability-panel deployment-panel">
          <Box aria-hidden="true" className="size-6 text-[#ffb994]" />
          <h2>Run on Native or JVM.</h2>
          <p>See how transports share the same HTTP core and choose a deployment path for your application.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><Link href="/docs/architecture/">Architecture</Link></Button>
            <Button asChild variant="outline"><Link href="/docs/deployment/">Deployment</Link></Button>
          </div>
        </div>
      </section>
    </main>
  );
}
