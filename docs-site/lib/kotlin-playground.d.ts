declare module "kotlin-playground" {
  export interface KotlinHint {
    completion?: { import?: string };
    className?: string;
    displayText?: string;
    hint?: () => void;
  }

  export interface KotlinHints {
    list: Array<KotlinHint | string>;
    selectedHint?: number;
  }

  export interface KotlinHintOptions {
    completeSingle?: boolean;
    hint?: {
      (editor: KotlinCodeMirror, done: (result: KotlinHints | null) => void, options: KotlinHintOptions): void;
      async?: boolean;
      supportsSelection?: boolean;
    };
  }

  export interface KotlinCodeMirror {
    focus(): void;
    refresh(): void;
    setValue(source: string): void;
    clearHistory(): void;
    getOption(name: "hintOptions"): KotlinHintOptions | undefined;
    showHint(options?: KotlinHintOptions | KotlinCodeMirror): void;
    closeHint(): void;
  }

  export interface KotlinEditor {
    getCode(): string;
    execute(): void;
    codemirror: KotlinCodeMirror;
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
