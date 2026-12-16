import type { IngestReportOptions, ParsedReportDocument, TopicSpec } from "./index.js";

export function decodeHtmlEntities(input: string): string;
export function parseMarkdownReport(mdText: string, baseDir?: string): ParsedReportDocument;
export function parseHtmlReport(htmlText: string, baseDir?: string): ParsedReportDocument;
export function ingestReportToTopicSpec(
  inputPath: string,
  opts?: IngestReportOptions
): Promise<TopicSpec & { _ingestMeta: Record<string, unknown> }>;
