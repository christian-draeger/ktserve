import type { Metadata } from "next";
import Link from "next/link";

import { docsHref, ktServeStory } from "@/lib/navigation";

export const metadata: Metadata = {
  title: ktServeStory.title,
  description: ktServeStory.description,
};

const sections = [
  ["first-test", "My first test was a reality check"],
  ["what-worked", "Where the speed came from"],
  ["the-results", "How ktServe measured up"],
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
          Axum and Go’s standard HTTP server set a high bar. Could Kotlin get there? Rust’s
          ownership model takes time to get comfortable with, and a small Go handler can feel like
          a lot of explicit error plumbing. I wanted to spend that attention on the business
          logic, and Kotlin is the language I enjoy doing that in.
        </p>
        <p>So the measuring started.</p>

        <h2 id={sections[0][0]}>{sections[0][1]}</h2>
        <p>
          The project began as a benchmark lab. Ktor/JVM, Ktor/Native and Rust/Axum served the
          same health check, small JSON response and route with an ID in the path. Both Ktor
          builds used CIO and shared their application code. The question was how far compiling
          to native code would take that stack.
        </p>
        <p>
          That first JSON run was a rude awakening. Ktor/Native managed about <strong>14,400 requests/s</strong> and
          Axum about <strong>249,000</strong>. The run used translated x86_64 Linux on an Apple M3 Max.
          The load generator shared the host with the servers, and the JVM warm-up was too short.
          The raw logs are still there.
          {" "}<a href="https://github.com/christian-draeger/ktserve/tree/main/results/20261122T221558Z">First measurement series</a>
        </p>
        <p>
          On a native x86_64 Linux runner, the profiles pointed to scheduling and synchronization
          in Ktor/Native. Axum’s samples showed a lot more networking and HTTP work. I’d wondered
          how much JSON cost. Now the interesting question was how much work it took just to get a
          request from a socket to a handler.
          {" "}<a href="https://github.com/christian-draeger/ktserve/blob/main/results/profiles.md">Early CPU profiles</a>
        </p>

        <h2 id={sections[1][0]}>{sections[1][1]}</h2>
        <p>
          I wanted a short path between the Linux kernel and a Kotlin handler. ktServe registers
          connections with <code>epoll</code>. Linux keeps track of which sockets are ready to read
          or write, and ktServe’s I/O loop gets those notifications in batches. One worker can
          handle many connections without checking each idle one for work.
          {" "}<a href="https://man7.org/linux/man-pages/man7/epoll.7.html">How epoll works</a>
        </p>
        <p>
          The loop reads from a ready socket, parses the request, runs the route and starts
          writing the response. If the client can only take part of it, the loop remembers where
          it stopped, serves other connections and picks up the write when the socket is ready
          again. Short synchronous handlers run directly on the loop. A route that needs to
          wait on another service can use a suspending handler.
          {" "}<Link href="/docs/architecture/">How a request moves through ktServe</Link>
        </p>
        <p>
          The transport uses the same Linux APIs a C server can use, including <code>epoll_wait</code>,{" "}
          <code>recv</code> and <code>send</code>. Kotlin/Native passes existing byte buffers directly to
          those calls. The HTTP parser works in the request buffer and decodes headers on demand.
          Fewer copies and fewer handoffs leave more time for the request itself. The numbers
          below compare the whole server with Axum and Go. A comparison with C would need a
          matched C benchmark.
          {" "}<a href="https://github.com/christian-draeger/ktserve/blob/main/components/ktserve/src/nativeMain/kotlin/codes/draeger/ktserve/transport/EpollTransport.kt">Linux transport code</a>
        </p>
        <p>
          The big throughput jump came from a second worker. In the expanded Linux run, Eager
          raised median JSON throughput over a fixed single worker by <strong>44% on x86_64</strong> and{" "}
          <strong>29% on ARM64</strong>. Eager picks a worker count at startup from the available CPU
          budget. It chose two on those runners. An extra worker can raise CPU cost and p99 under
          saturation, so the comparison also measured both at a fixed request rate.
          {" "}<a href="https://github.com/christian-draeger/ktserve/pull/207">Worker measurements and decision</a>
        </p>
        <p>
          I liked some ideas a lot more before the numbers came in. Sending headers and the body
          from separate buffers gave mixed results. A custom JSON sink used more CPU, so the
          regular <code>kotlinx.serialization</code> path stayed. That was a satisfying result.
          Ordinary Kotlin was already doing a good job.
          {" "}<a href="https://github.com/christian-draeger/ktserve/blob/main/results/performance-research.md#experiments-in-this-investigation">What the experiments showed</a>
        </p>

        <h2 id={sections[2][0]}>{sections[2][1]}</h2>
        <p>
          This was the fun part. In the November 25 expanded run, ktServe Eager landed in the
          top three in all six endpoint and architecture comparisons. It came in ahead of Go’s{" "}
          <code>net/http</code> in all six and ahead of Axum in five. The small JSON route on ARM64
          was especially close. The table shows medians for that route, in requests per second.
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
          Micronaut edged out Eager on x86_64 JSON. Axum used substantially less CPU in a separate
          mixed workload that called an upstream service. I want those results in the open, too.
          The table covers small HTTP/1.1 responses with 16 connections and three trials per
          configuration. Within each comparison, the load generator and server shared a
          GitHub-hosted VM. For a deployment decision, I’d run the same comparison with my own workload.
          {" "}<a href="/benchmarks.html#comparison-title">Full benchmark dashboard</a>
          {" · "}<a href="https://github.com/christian-draeger/ktserve/actions/runs/45703651346">Ranking run and raw logs</a>
          {" · "}<a href="https://github.com/christian-draeger/ktserve/blob/1fc6226cc690561bea43c54d38ecb4555b698c21/results/upstream-reuse-45727255618/README.md">Upstream workload</a>
        </p>

        <h2 id={sections[3][0]}>{sections[3][1]}</h2>
        <p>
          My favorite demo barely looks like a demo. A folder becomes a static site. A little
          JSON piped to the CLI becomes an endpoint. That’s handy for a local API fixture, a
          preview of a static build or an integration test that needs a tiny server.
        </p>
        <div className="code-window">
          <pre tabIndex={0} aria-label="Serve a directory or a JSON fixture"><code>{[
            "ktserve serve ./public",
            "printf '%s\\n' '{\"status\":\"ok\"}' | ktserve serve -",
          ].join("\n")}</code></pre>
        </div>
        <p>
          When the fixture grows into a service, the routes can live in a single Kotlin file.
          The CLI preview uses the Kotlin toolchain to compile it. The resulting executable can
          run on its own. I like that for small webhooks, internal APIs and little tools I can
          hand to someone as a binary.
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
