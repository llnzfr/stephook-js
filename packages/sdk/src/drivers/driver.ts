/** Offers journeys to agents over one connection, as one tool each, and answers their calls. */
import { collectArgs, compileJourney, type Adapter } from '@stephook/protocol';
import type { AgentDriver } from '../seams';
import { defaultLimits, notRun, performCall, type Limits, type Memory } from './call';
import type { AgentConnection } from './connection';
import { describeTool, type CallResult } from './tool';

export function createDriver(
  name: Adapter,
  connection: AgentConnection,
  limits: Limits = defaultLimits,
): AgentDriver {
  const detachers = new Map<string, () => void>();

  const driver: AgentDriver = {
    name,
    attach(journey, context) {
      driver.detach(journey.id);
      const machine = compileJourney(journey);
      const schema = collectArgs(journey);
      const memory: Memory = { values: {} };
      const detached = new AbortController();
      const { toolName } = context;
      let isBusy = false;

      const handle = async (input: unknown, cancelled: AbortSignal) => {
        if (detached.signal.aborted) return notRun('cancelled', 'This task is turned off.');
        if (isBusy) return notRun('busy', 'This task is already running. Wait for that call.');
        isBusy = true;
        const from = Date.now();
        const signal = AbortSignal.any([cancelled, detached.signal]);
        const call = { journey, machine, schema, context, memory, signal, limits };
        const result = await performCall(call, input).catch((error: unknown): CallResult => {
          context.emit({ type: 'sdk_error', during: `${name}.call`, error });
          return {
            status: 'failed',
            error: { kind: 'unexpected', message: 'This task broke on the page.' },
          };
        });
        isBusy = false;
        // Never the message: it can be the site's own, with what the person typed in it.
        const { kind, step } = result.error ?? {};
        context.emit({
          type: 'tool_call',
          toolName,
          driver: name,
          status: result.status,
          ...(result.goal !== undefined && { goal: result.goal }),
          ms: Date.now() - from,
          ...(kind !== undefined && { errorKind: kind }),
          ...(step !== undefined && { step }),
        });
        return result;
      };

      let offered = '';
      let registration = new AbortController();
      /** Offers the tool, and again when settings change what agents read. */
      const offer = async () => {
        const tool = describeTool(journey, context);
        const next = JSON.stringify(tool);
        if (next === offered) return;
        offered = next;
        registration.abort();
        registration = new AbortController();
        const { signal } = registration;
        const result = await connection.register(tool, handle, signal);
        if (signal.aborted) return;
        context.emit(
          result.ok
            ? { type: 'tool_registered', toolName, driver: name, binding: result.binding }
            : {
                type: 'tool_unavailable',
                toolName,
                driver: name,
                reason: result.reason,
                ...(result.error !== undefined && { error: result.error }),
              },
        );
      };
      const unsubscribe = context.subscribe(() => void offer());
      detachers.set(journey.id, () => {
        unsubscribe();
        registration.abort();
        detached.abort();
      });
      void offer();
    },
    detach(journeyId) {
      detachers.get(journeyId)?.();
      detachers.delete(journeyId);
    },
  };
  return driver;
}
