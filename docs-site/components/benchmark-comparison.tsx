"use client";

import { useState } from "react";

const runUrl = "https://github.com/christian-draeger/ktserve/tree/1fc6226cc690561bea43c54d38ecb4555b698c21/results/20261125T213042Z-x86_64-users";

// Medians of the valid trials in the linked results.csv, ordered by throughput.
// Show the ktServe default alongside every competitor configuration in this run.
const frameworks = [
  { id: "ktserve-eager", name: "ktServe", throughput: 230311.627, memory: 22640 },
  { id: "micronaut", name: "Micronaut", throughput: 218219.377, memory: 395984 },
  { id: "rust-axum", name: "Axum (Rust)", throughput: 201589.186, memory: 4244 },
  { id: "aspnet-core", name: "ASP.NET Core", throughput: 176972.776, memory: 92600 },
  { id: "go-http", name: "Go (net/http)", throughput: 175585.353, memory: 13864 },
  { id: "elysia-bun", name: "Elysia (Bun)", throughput: 160813.752, memory: 59656 },
  { id: "vertx", name: "Vert.x", throughput: 159971.106, memory: 274824 },
  { id: "quarkus", name: "Quarkus", throughput: 128005.137, memory: 270280 },
  { id: "spring-webflux", name: "Spring Boot WebFlux", throughput: 108278.893, memory: 538748 },
  { id: "hono-node", name: "Hono (Node.js)", throughput: 94134.160, memory: 100716 },
  { id: "javalin", name: "Javalin", throughput: 92823.462, memory: 587924 },
  { id: "http4k", name: "http4k", throughput: 84693.630, memory: 383668 },
  { id: "spring-boot", name: "Spring Boot MVC", throughput: 80337.905, memory: 401556 },
  { id: "ktor-jvm", name: "Ktor (JVM)", throughput: 42741.958, memory: 413432 },
  { id: "ktor-native", name: "Ktor (Native)", throughput: 16990.058, memory: 174372 },
  { id: "fastapi", name: "FastAPI", throughput: 12107.325, memory: 56024 },
  { id: "flask", name: "Flask", throughput: 4575.139, memory: 37016 },
  { id: "django", name: "Django", throughput: 1658.711, memory: 55684 },
];

const metrics = ([
  { key: "throughput", label: "Throughput", direction: "Higher is better", arrow: "↓" },
  { key: "memory", label: "Peak memory", direction: "Lower is better", arrow: "↑" },
] as const).map((metric) => ({
  ...metric,
  max: Math.max(...frameworks.map((framework) => framework[metric.key])),
}));

export function BenchmarkComparison() {
  const [sortMetric, setSortMetric] = useState<(typeof metrics)[number]["key"]>("throughput");
  const rankedFrameworks = [...frameworks].sort((first, second) => {
    const throughputOrder = second.throughput - first.throughput;
    return sortMetric === "memory" ? first.memory - second.memory || throughputOrder : throughputOrder;
  });
  const sortDescription = sortMetric === "throughput" ? "Highest throughput first" : "Lowest peak memory first";

  return (
    <section className="site-wrap benchmark-comparison" id="performance" aria-labelledby="comparison-title">
      <div className="comparison-intro">
        <h2 id="comparison-title">How ktServe compares</h2>
        <p>Throughput and peak memory across frameworks serving the same small JSON response.</p>
        <a className="comparison-link" href="/benchmarks.html#overview">Explore the benchmark lab <span aria-hidden="true">↗</span></a>
      </div>
      <figure className="comparison-chart" data-sort={sortMetric} aria-labelledby="comparison-title">
        <div className="comparison-legend" role="group" aria-label="Sort frameworks">
          {metrics.map(({ key, label, direction, arrow }) => (
            <button
              className="comparison-metric"
              type="button"
              data-metric={key}
              key={key}
              aria-label={label}
              aria-describedby={`comparison-${key}-direction`}
              aria-pressed={key === sortMetric}
              aria-controls="comparison-rows"
              onClick={() => setSortMetric(key)}
            >
              <span className="comparison-swatch" aria-hidden="true" />
              <span>{label} <small id={`comparison-${key}-direction`}>{direction}</small></span>
              <span className="comparison-sort-arrow" aria-hidden="true">{arrow}</span>
            </button>
          ))}
        </div>
        <p className="sr-only" role="status">{sortDescription}.</p>
        <ul className="comparison-rows" id="comparison-rows" aria-label="Frameworks">
          {rankedFrameworks.map((framework) => (
            <li className="comparison-row" data-highlight={framework.id === "ktserve-eager" ? "" : undefined} key={framework.id}>
              <span className="comparison-name">{framework.name}</span>
              <div className="comparison-bars">
                {metrics.map(({ key, label, max }) => (
                  <span className="comparison-track" data-metric={key} key={key} role="meter"
                    aria-label={`${framework.name} relative ${label.toLowerCase()}`} aria-valuenow={framework[key] / max} aria-valuemax={1}>
                    <span className="comparison-bar" style={{ width: `${framework[key] / max * 100}%` }} />
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <figcaption className="comparison-caption">
          Trial medians. Server and load generator shared a Linux x86-64 GitHub Actions runner. Each metric has its own scale. <a href={runUrl}>Run conditions and raw data</a>
        </figcaption>
      </figure>
    </section>
  );
}
