import type { BatchTopicItem, BuildImpulseBatchOptions, ImpulseBatchResult } from "./index.js";

export function buildImpulseBatch(
  items: Array<string | BatchTopicItem>,
  opts?: BuildImpulseBatchOptions
): Promise<ImpulseBatchResult>;
