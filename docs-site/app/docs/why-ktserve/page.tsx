import type { Metadata } from "next";
import Link from "next/link";

import { docsHref, ktServeStory } from "@/lib/navigation";

export const metadata: Metadata = {
  title: ktServeStory.title,
  description: ktServeStory.description,
};

const sections = [
  ["first-test", "My first test was a reality check"],
  ["what-worked", "Where I found the speed"],
  ["the-results", "The numbers I was waiting for"],
  ["try-it", "What I’d use a tiny server for"],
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
          I started with a benchmark lab. I gave Ktor/JVM, Ktor/Native and Rust/Axum the same
          health check, the same small JSON response and the same route with an ID in the path.
          I used CIO and the same application code in both Ktor builds. I wanted to see how far
          compiling to native code would get me.
          My first JSON run was a rude awakening. Ktor/Native managed about <strong>14,400 requests/s</strong> and
          Axum about <strong>249,000</strong>. I ran both in translated x86_64 Linux on an Apple M3 Max.
          My load generator shared the host, and I hadn’t warmed up the JVM enough. I kept the raw logs.
          {" "}<a href="https://github.com/christian-draeger/ktserve/tree/main/results/20261122T221558Z">First measurement series</a>
        </p>
        <p>
          When I profiled both servers on a native Linux x86_64 runner, I kept seeing scheduling
          and synchronization in the Ktor/Native samples. In Axum’s profile I saw a lot more
          networking and HTTP work. I’d wondered how much JSON cost. Now I wanted to
          see how much work it took just to get a request from a socket to a handler.
          {" "}<a href="https://github.com/christian-draeger/ktserve/blob/main/results/profiles.md">Early CPU profiles</a>
        </p>

        <h2 id={sections[1][0]}>{sections[1][1]}</h2>
        <p>
          On Linux, I wanted a short path between the kernel and my Kotlin handlers. I register
          connections with <code>epoll</code>. The kernel keeps track of which sockets are ready to
          read or write, and my I/O loop gets those notifications in batches. That lets one loop
          handle many connections without checking each idle one for work.
          {" "}<a href="https://man7.org/linux/man-pages/man7/epoll.7.html">How epoll works</a>
        </p>
        <p>
          I still run the loop in ktServe. When a socket is ready, I read the bytes, parse the
          request, run the route and start writing the response. If the client can only take part of
          the response, I keep track of where I stopped and let the loop serve other connections
          until the socket is ready again. I run short handlers directly on the loop and let them
          suspend when they need to wait on another service. I keep that machinery out of the route
          code. At that level I’m still writing ordinary Kotlin.
          {" "}<Link href="/docs/architecture/">How I move a request through ktServe</Link>
        </p>
        <p>
          At the socket boundary I call the same Linux APIs I’d use in C, including <code>epoll_wait</code>,{" "}
          <code>recv</code> and <code>send</code>. Kotlin/Native lets me pass existing byte buffers straight to
          those calls. I also scan the request in its buffer and decode headers on demand. I want
          fewer copies, fewer handoffs and less work per request. For the performance of the whole
          server, my numbers below come from comparisons with Axum and Go. I’d need a matched C
          benchmark to put a number on how close I am to a C server.
          {" "}<a href="https://github.com/christian-draeger/ktserve/blob/main/components/ktserve/src/nativeMain/kotlin/codes/draeger/ktserve/transport/EpollTransport.kt">My Linux transport code</a>
        </p>
        <p>
          I got the big throughput jump when I let ktServe use a second worker. In my expanded
          Linux run, I compared a fixed single worker with Eager and saw median JSON throughput
          go up by <strong>44% on x86_64</strong> and <strong>29% on ARM64</strong>. I built Eager to choose its worker
          count at startup from the available CPU budget. It chose two on those runners. I also
          measured CPU and p99 separately at a fixed request rate, because a second worker can
          cost more CPU and raise p99 under saturation. I wanted it to earn its place.
          {" "}<a href="https://github.com/christian-draeger/ktserve/pull/207">Worker measurements and decision</a>
        </p>
        <p>
          I liked some of my ideas a lot more before I measured them. I tried sending headers
          and the body from separate buffers and got mixed results. I tried a custom JSON sink
          and watched it use more CPU. So I stuck with the regular <code>kotlinx.serialization</code> path.
          I’m particularly happy about that one. I wanted to keep writing ordinary Kotlin and
          the measurements gave me every reason to.
          {" "}<a href="https://github.com/christian-draeger/ktserve/blob/main/results/performance-research.md#experiments-in-this-investigation">The experiments I kept and dropped</a>
        </p>

        <h2 id={sections[2][0]}>{sections[2][1]}</h2>
        <p>
          This was the fun part. In my November 25 expanded run, I saw ktServe Eager land in the
          top three in all six endpoint and architecture comparisons. It came in ahead of Go’s{" "}
          <code>net/http</code> in all six and ahead of Axum in five. I was especially happy to see how
          close the small JSON route was on ARM64. I’ve put the medians for that route below, in requests per second.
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
          I also saw Micronaut edge out Eager on x86_64 JSON, and I measured substantially lower
          CPU use for Axum in a separate mixed workload that called an upstream service. I want
          those results in the open, too. For the table above, I measured small HTTP/1.1 responses
          with 16 connections and three trials per configuration. I ran the load generator and
          server on the same GitHub-hosted VM within each comparison. I’m happy to see this Kotlin
          server run with those stacks on these routes. I’d measure a workload closer to my app
          before making a deployment decision.
          {" "}<a href="/benchmarks.html#comparison-title">Full benchmark dashboard</a>
          {" · "}<a href="https://github.com/christian-draeger/ktserve/actions/runs/45703651346">Ranking run and raw logs</a>
          {" · "}<a href="https://github.com/christian-draeger/ktserve/blob/1fc6226cc690561bea43c54d38ecb4555b698c21/results/upstream-reuse-45727255618/README.md">Upstream workload</a>
        </p>

        <h2 id={sections[3][0]}>{sections[3][1]}</h2>
        <p>
          My favorite demo barely looks like a demo. I point the CLI at a folder and it serves
          the files. I pipe it some JSON and I have an endpoint. I’d use that for a local API
          fixture, to preview a static build, or to start a tiny server before an integration test
          makes its first request.
        </p>
        <div className="code-window">
          <pre tabIndex={0} aria-label="Serve a directory or a JSON fixture"><code>{[
            "ktserve serve ./public",
            "printf '%s\\n' '{\"status\":\"ok\"}' | ktserve serve -",
          ].join("\n")}</code></pre>
        </div>
        <p>
          When my fixture turns into a real service, I write the routes in Kotlin. I can give the
          CLI preview a single Kotlin file, compile it with the Kotlin toolchain and start the
          native executable directly. I like that for small webhooks, internal APIs and little
          tools I can hand to someone as a binary.
          {" "}<Link href="/docs/cli/">CLI guide</Link>
        </p>
        <div className="code-window">
          <pre tabIndex={0} aria-label="Standalone ktServe routes for plain text and JSON"><code>{[
            "import codes.draeger.ktserve.json",
            "import codes.draeger.ktserve.serve",
            "import codes.draeger.ktserve.text",
            "",
            "fun main() = serve(port = 8080) {",
            "    get(\"/health\") { text(\"ok\") }",
            "    get(\"/status\") { json(mapOf(\"status\" to \"ok\")) }",
            "}",
          ].join("\n")}</code></pre>
        </div>
        <p>
          This is the bit that still makes me grin. After all those profiles, all that kernel
          work and all those benchmark runs, this is what I get to write.
          {" "}<Link href="/docs/kotlin/">Kotlin quickstart</Link>
          {" · "}<Link href="/">Browser terminal</Link>
        </p>
      </div>
    </article>
  );
}
