import Link from "next/link";
import { BookOpen, Box, Cable, Code2, Layers3, Play, Terminal } from "lucide-react";
import { HeroConsole } from "@/components/hero-console";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { playground } from "@/lib/playground";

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
              <Button asChild size="lg" variant="outline"><Link href={playground.href}><Play aria-hidden="true" /> Try Live Preview</Link></Button>
            </div>
          </div>
          <HeroConsole />
        </div>
      </section>

      <section className="site-wrap entry-section" aria-labelledby="entry-title">
        <h2 id="entry-title">What are you building?</h2>
        <div className="entry-grid">
          {entryPoints.map(({ title, description, href, icon: Icon }) => (
            <Link className="block rounded-2xl" key={href} href={href}>
              <Card className="entry-card h-full gap-0 ring-0">
                <CardHeader className="p-0">
                  <span className="entry-icon"><Icon aria-hidden="true" className="size-5" /></span>
                  <CardTitle><h3>{title}</h3></CardTitle>
                  <CardDescription className="text-base leading-relaxed">{description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="site-wrap capability-section" aria-label="Explore ktServe">
        <Card className="capability-panel ring-0">
          <CardHeader className="gap-3.5 p-0">
            <Layers3 aria-hidden="true" className="size-6 text-primary" />
            <CardTitle><h2>A core you can extend.</h2></CardTitle>
            <CardDescription className="text-base leading-relaxed">Add request validation, OpenAPI, CORS, access logs, bearer parsing, or OpenTelemetry through separate modules.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Button asChild variant="outline"><Link href="/docs/extensions/">Explore extensions</Link></Button>
          </CardContent>
        </Card>
        <Card className="capability-panel deployment-panel ring-0">
          <CardHeader className="gap-3.5 p-0">
            <Box aria-hidden="true" className="size-6 text-[#ffb994]" />
            <CardTitle><h2>Run on Native or JVM.</h2></CardTitle>
            <CardDescription className="text-base leading-relaxed">See how transports share the same HTTP core and choose a deployment path for your application.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2 p-0">
            <Button asChild variant="outline"><Link href="/docs/architecture/">Architecture</Link></Button>
            <Button asChild variant="outline"><Link href="/docs/deployment/">Deployment</Link></Button>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
