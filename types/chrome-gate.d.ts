import type { ImpulseViewportId } from "./index.js";

export function getChromeSandboxArgs(): string[];
export function detectChromeBinary(): string | null;
export function computeFrameMotionPct(
  imgPathA: string,
  imgPathB: string
): { meanDiffPct: number; changedAreaPct: number };
export function checkMustShowCoverage(
  mustShowExact?: string[],
  renderedTexts?: string[]
): string[];
export function buildDomProbeExpression(
  vpId?: ImpulseViewportId,
  opts?: { openCanvas?: boolean; spatialPan?: boolean }
): string;
export function countDomIssues(dom: Record<string, unknown> | null | undefined): number;
export function createChromeAuditPool(): Promise<{
  auditScene(opts: Record<string, unknown>): Promise<Record<string, unknown>>;
  auditHarnessFile(opts: Record<string, unknown>): Promise<Record<string, unknown>>;
  close(): Promise<void>;
}>;
export function auditSceneDualViewport(
  opts: Record<string, unknown>
): Promise<Record<string, unknown>>;
