import type { ImpulseSymbolDomain, TopicSpec } from "./index.js";

export const SYMBOL_DOMAINS: readonly ImpulseSymbolDomain[];
export const IMPULSE_SYMBOLS: Record<string, Record<string, unknown>>;
export const SYMBOLS_BROWSER_SOURCE: string;

export function listSymbolsByDomain(
  domain?: ImpulseSymbolDomain | string
): Record<string, Array<Record<string, unknown>>> | Array<Record<string, unknown>>;
export function suggestSymbolsForTopic(topicSpec?: Partial<TopicSpec>): {
  domains: ImpulseSymbolDomain[];
  symbols: string[];
  entries: Array<{ id: string; domain: ImpulseSymbolDomain; label: string }>;
  guide: string;
};
