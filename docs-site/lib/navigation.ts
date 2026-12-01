import { playground } from "./playground";

export const docsHref = "/docs/";

export const ktServeStory = {
  title: "Why I built ktServe",
  href: "/docs/why-ktserve/",
  description: "I wanted the speed of a small native HTTP server and the Kotlin I actually like to write.",
};

type GuideSlug = "kotlin" | "cli" | "extensions" | "integrations" | "deployment" | "architecture";

export type Guide = {
  slug: GuideSlug;
  title: string;
  href: string;
  description: string;
  sections: ReadonlyArray<{ id: string; title: string }>;
};

export const guides: readonly Guide[] = [
  {
    slug: "kotlin",
    title: "Kotlin quickstart",
    href: "/docs/kotlin/",
    description: "Add the Gradle dependency and build your first JSON endpoint on the JVM or Kotlin/Native.",
    sections: [
      { id: "gradle", title: "Add the Gradle dependency" },
      { id: "json-route", title: "Register a JSON route" },
    ],
  },
  {
    slug: "cli",
    title: "Command line",
    href: "/docs/cli/",
    description: "Download the native CLI to serve files, respond with JSON or run a Kotlin application.",
    sections: [
      { id: "cli-install", title: "Install the CLI" },
      { id: "direct-https", title: "Direct HTTPS downloads" },
      { id: "cli-run", title: "Serve inline JSON" },
      { id: "cli-test", title: "Test the response" },
      { id: "cli-kotlin", title: "Run Kotlin from the terminal" },
      { id: "cli-typed", title: "Validate a typed API and generate OpenAPI" },
      { id: "cli-directory", title: "Serve a directory or configure HTTPS" },
    ],
  },
  {
    slug: "extensions",
    title: "Extensions",
    href: "/docs/extensions/",
    description: "Add CORS, Bearer parsing, validation, OpenAPI, access logging or OpenTelemetry.",
    sections: [
      { id: "setup", title: "Install from Maven Central" },
      { id: "catalog", title: "Find an extension" },
      { id: "cors", title: "CORS" },
      { id: "bearer", title: "Bearer" },
      { id: "validation", title: "Validation" },
      { id: "openapi", title: "OpenAPI" },
      { id: "swagger-ui", title: "Swagger UI" },
      { id: "access-log", title: "Access logging" },
      { id: "opentelemetry", title: "OpenTelemetry" },
    ],
  },
  {
    slug: "integrations",
    title: "Framework integrations",
    href: "/docs/integrations/",
    description: "Use ktServe as a Ktor engine or with Spring Boot WebFlux.",
    sections: [
      { id: "ktor", title: "Ktor" },
      { id: "webflux", title: "Spring Boot WebFlux" },
    ],
  },
  {
    slug: "deployment",
    title: "Deployment",
    href: "/docs/deployment/",
    description: "Download a native executable and configure limits and server observation.",
    sections: [
      { id: "native-download", title: "Try a native download" },
      { id: "server-limits", title: "Set bounds and observe traffic" },
    ],
  },
  {
    slug: "architecture",
    title: "Architecture",
    href: "/docs/architecture/",
    description: "Follow a request through the platform transport and shared Kotlin HTTP core.",
    sections: [{ id: "architecture", title: "The request path" }],
  },
];

export const docSearchItems = [
  { title: "Documentation", href: docsHref, description: "Quickstarts, guides and platform support." },
  playground,
  ktServeStory,
  ...guides.flatMap((guide) => [
    { title: guide.title, href: guide.href, description: guide.description },
    ...guide.sections.map(({ id, title }) => ({
      title,
      href: `${guide.href}#${id}`,
      description: guide.title,
    })),
  ]),
];
