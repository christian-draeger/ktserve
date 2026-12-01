import type { Metadata } from "next";
import Link from "next/link";

import { docsHref, ktServeStory } from "@/lib/navigation";

export const metadata: Metadata = {
  title: ktServeStory.title,
  description: ktServeStory.description,
};

const sections = [
  ["first-test", "The first test was a reality check"],
  ["what-worked", "What actually made it fast"],
  ["the-results", "The numbers I was waiting for"],
  ["try-it", "A tiny server is a useful thing"],
] as const;

const results = [
  ["ktServe · Eager", "222,716", "125,621"],
  ["Axum · Rust", "205,732", "127,820"],
  ["net/http · Go", "175,772", "113,455"],
  ["Micronaut · Kotlin", "228,087", "99,805"],
  ["Spring Boot MVC · Java", "103,753", "33,998"],
  ["Ktor CIO · Kotlin/JVM", "40,217", "17,709"],
] as const;

export default function WhyKtServe() {
  return (
    <article className="docs-guide-layout">
      <header className="docs-heading">
        <nav className="docs-breadcrumb" aria-label="Breadcrumb">
          <Link href={docsHref}>Documentation</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{ktServeStory.title}</span>
        </nav>
        <h1>{ktServeStory.title}</h1>
        <p>{ktServeStory.description}</p>
      </header>

      <nav className="docs-toc" aria-label="On this page">
        <p>On this page</p>
        <ul>
          {sections.map(([id, title]) => <li key={id}><a href={"#" + id}>{title}</a></li>)}
        </ul>
      </nav>

      <div className="docs-body docs-prose">
        <p>
          I like opening a Kotlin file and understanding the feature before I’ve finished my coffee.
          Nullability is right there in the types. A small data class says what the API returns.
          A route can just read like a route.
        </p>
        <p>
          I respect Rust and Go. Axum and Go’s standard HTTP server set a high bar, and I wanted to
          know if Kotlin could reach it. Reading application code is a different experience for me.
          Rust’s ownership model takes time to get comfortable with. In Go, even a small handler
          can feel like a lot of explicit error plumbing. That trade-off makes sense for plenty
          of projects. I wanted to spend my time reading the business logic, and Kotlin is the
          language I enjoy doing that in.
        </p>
        <p>So I started measuring.</p>

        <h2 id={sections[0][0]}>{sections[0][1]}</h2>
        <p>
          The original repo was a benchmark lab. Ktor/JVM, Ktor/Native and Rust/Axum each served
          a health check, a small typed JSON response and a route with an ID in the path.
          The two Ktor builds shared their application code and used CIO. That let us ask whether
          compiling to native code was enough to make this particular Kotlin stack competitive.
          The first JSON run was a rude awakening. Ktor/Native managed about <strong>14,400 requests/s</strong> and
          Axum about <strong>249,000</strong>. The runner was an Apple M3 Max running translated x86_64 Linux,
          the load generator shared the host, and our JVM warm-up needed work. We kept the raw logs.
          {" "}<a href="https://github.com/christian-draeger/ktserve/tree/main/results/20261122T221558Z">First measurement series</a>
        </p>
        <p>
          Profiles on a native Linux x86_64 runner gave us a better question. The Ktor/Native
          samples pointed at scheduling and synchronization. Axum spent much of its sampled time
          in networking and HTTP work. JSON had seemed like a good place to look. Now I
          wanted to know how much we were doing just to get a request from a socket to a handler.
          {" "}<a href="https://github.com/christian-draeger/ktserve/blob/main/results/profiles.md">Early CPU profiles</a>
        </p>

        <h2 id={sections[1][0]}>{sections[1][1]}</h2>
        <p>
          The first ktServe prototype gave each connection an owning I/O loop. On Linux, epoll
          tells the loop which sockets can make progress. Small synchronous handlers run there
          directly. Kotlin still handles routing, serialization and application code, and
          routes that wait on other services can suspend. The parser scans ranges in a byte
          buffer and avoids decoding headers the application never asks for. Each of those
          decisions keeps a little unnecessary work out of every request.
          {" "}<Link href="/docs/architecture/">How a request moves through ktServe</Link>
        </p>
        <p>
          The big throughput jump came from giving the connection owners more room to work. In
          the expanded Linux run, going from a fixed single worker to Eager lifted our median
          JSON throughput by <strong>44% on x86_64</strong> and <strong>29% on ARM64</strong>. Eager started two
          workers on those runners. It picks the count at startup from the available CPU budget.
          More workers can also cost CPU and raise p99 under saturation, so we measured that
          separately at a fixed request rate. I wanted the extra worker to earn its place.
          {" "}<a href="https://github.com/christian-draeger/ktserve/pull/207">Worker measurements and decision</a>
        </p>
        <p>
          Some of the ideas I liked most went nowhere. Sending headers and the body from separate
          buffers looked like an easy win. It went both ways across measurements. A custom JSON
          sink was worse. It used more CPU, so the regular <code>kotlinx.serialization</code> path won.
          I’m particularly happy about that one. I wanted to keep writing ordinary Kotlin and
          the measurements gave me every reason to.
          {" "}<a href="https://github.com/christian-draeger/ktserve/blob/main/results/performance-research.md#experiments-in-this-investigation">The experiments we kept and dropped</a>
        </p>

        <h2 id={sections[2][0]}>{sections[2][1]}</h2>
        <p>
          This was the fun part. In our November 25 expanded run, ktServe’s Eager configuration
          placed in the top three in all six endpoint and architecture comparisons. It was ahead
          of Go’s <code>net/http</code> in all six and ahead of Axum in five. The small JSON route on
          ARM64 was especially close. Here are the medians for that route, in requests per second.
        </p>
        <div className="docs-article-table" role="region" aria-label="JSON benchmark results" tabIndex={0}>
          <table>
            <thead>
              <tr><th scope="col">Server</th><th scope="col">Linux x86_64</th><th scope="col">Linux ARM64</th></tr>
            </thead>
            <tbody>
              {results.map(([server, x86, arm], index) => (
                <tr key={server} data-ktserve={index === 0 || undefined}>
                  <th scope="row">{server}</th><td>{x86}</td><td>{arm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Micronaut was a little ahead of Eager on x86_64 JSON. Axum still used substantially less
          CPU in our separate mixed workload with calls to an upstream service. That’s exactly the
          kind of result I want in the open. The table above measures small HTTP/1.1 responses with
          16 connections and three trials per configuration. Within each comparison, the load
          generator and server shared a GitHub-hosted VM. It tells me this Kotlin server can run
          with those stacks on these routes. I’d use a workload closer to the application to make
          a deployment decision.
          {" "}<a href="/benchmarks.html#comparison-title">Full benchmark dashboard</a>
          {" · "}<a href="https://github.com/christian-draeger/ktserve/actions/runs/45703651346">Ranking run and raw logs</a>
          {" · "}<a href="https://github.com/christian-draeger/ktserve/blob/1fc6226cc690561bea43c54d38ecb4555b698c21/results/upstream-reuse-45727255618/README.md">Upstream workload</a>
        </p>

        <h2 id={sections[3][0]}>{sections[3][1]}</h2>
        <p>
          My favorite demo barely looks like a demo. Give the CLI a folder and it serves it.
          Give it some JSON on stdin and it gives you an endpoint. I’d use that for a local
          API fixture, a preview of a static build, or a small server a CI integration test can
          start before it makes its first request.
        </p>
        <div className="code-window">
          <pre tabIndex={0} aria-label="Serve a directory or a JSON fixture"><code>{[
            "ktserve serve ./public",
            "printf '%s\\n' '{\"status\":\"ok\"}' | ktserve serve -",
          ].join("\n")}</code></pre>
        </div>
        <p>
          When the fixture turns into a real service, write the route in Kotlin. The CLI preview
          can compile a single Kotlin file into a native executable. That step uses the Kotlin
          toolchain. The compiled server starts on its own. I like that for small webhooks,
          internal APIs and little tools I can hand to someone as a binary.
          {" "}<Link href="/docs/cli/">CLI guide</Link>
        </p>
        <div className="code-window">
          <pre tabIndex={0} aria-label="A standalone ktServe Kotlin route"><code>{[
            "import codes.draeger.ktserve.serve",
            "import codes.draeger.ktserve.text",
            "",
            "fun main() = serve(port = 8080) {",
            "    get(\"/health\") { text(\"ok\") }",
            "}",
          ].join("\n")}</code></pre>
        </div>
        <p>
          This is the bit that still makes me grin. After all those profiles, all that kernel
          work and all those benchmark runs, this is what I get to write.
          {" "}<Link href="/docs/kotlin/">Build your first route</Link>
          {" · "}<Link href="/">Try it in the browser terminal</Link>
        </p>
      </div>
    </article>
  );
}
