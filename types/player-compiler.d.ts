export function compilePharosEmbedBundle(opts: Record<string, unknown>): {
  mountId: string;
  css: string;
  markup: string;
  script: string;
};
export function compileStandalonePlayerHtml(opts: Record<string, unknown>): string;
