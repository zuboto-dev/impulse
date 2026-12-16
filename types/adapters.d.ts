export const SUPPORTED_PROVIDERS: readonly string[];

export function normalizeAgentSpec(raw?: string | null): string;
export function resolveRepairAgentSpec(
  explicitRepairAgent?: string | null,
  fallbackAgent?: string
): string;
export function parseAgentSpec(rawSpec?: string | null): {
  spec: string;
  provider: string;
  model: string;
  effort: string;
};
export function detectEnvironmentTools(): Record<string, string | boolean>;
export function callImpulseModel(
  prompt: string,
  rawSpec?: string,
  label?: string
): Promise<{ text: string; sec: number; spec: string }>;
