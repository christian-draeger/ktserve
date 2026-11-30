export const playground = {
  href: "/docs/playground/",
  title: "Kotlin Playground",
  description: "Run ktServe examples or deploy a temporary HTTP preview.",
};

export const playgroundModes = [
  {
    id: "jvm",
    title: "Kotlin/JVM",
    description: "Edit and run a ktServe HTTP route on the JVM.",
    url: "https://kotlin-playground.draeger.codes/",
  },
  {
    id: "native",
    title: "Kotlin/Native",
    description: "Run a predefined ktServe example on Linux x86-64.",
    url: "https://kotlin-playground-native.draeger.codes/",
  },
  {
    id: "preview",
    title: "Live preview",
    description: "Edit your Kotlin server in the preview editor. Then choose Live-Preview öffnen and sign in to deploy it and get a temporary URL.",
    url: "https://kotlin-playground.draeger.codes/?mode=preview",
  },
] as const;

export type PlaygroundMode = (typeof playgroundModes)[number];

export function playgroundHref(id: PlaygroundMode["id"]) {
  return `${playground.href}?mode=${id}`;
}
