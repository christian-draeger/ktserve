declare module "kotlin-playground" {
  export interface KotlinEditor {
    getCode(): string;
    execute(): void;
    codemirror: { refresh(): void };
  }

  export default function KotlinPlayground(
    target: HTMLElement,
    options: {
      server: string;
      version: string;
      getInstance: (editor: KotlinEditor) => void;
    },
  ): Promise<void>;
}
