declare module "kotlin-playground" {
  export default function KotlinPlayground(
    target: HTMLElement,
    options: {
      server: string;
      version: string;
      getInstance: (editor: { getCode(): string }) => void;
    },
  ): Promise<void>;
}
