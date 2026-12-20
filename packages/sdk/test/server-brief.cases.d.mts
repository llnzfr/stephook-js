import type { brief, clearBriefs } from '../src/server';

export const cases: Record<string, (tools: never) => Promise<void>>;
export function run(
  name: string,
  server: { brief: typeof brief; clearBriefs: typeof clearBriefs },
): Promise<void>;
