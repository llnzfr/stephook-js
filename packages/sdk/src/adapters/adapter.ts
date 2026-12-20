/** Offers journeys to agents over one connection, as one tool each, and answers their calls. */
import type { Adapter } from '@stephook/protocol';
import type { AgentAdapter } from '../seams';
import type { AgentConnection } from './connection';
import { describeTool } from './tool';

export function createAdapter(name: Adapter, connection: AgentConnection): AgentAdapter {
  const detachers = new Map<string, () => void>();

  const adapter: AgentAdapter = {
    name,
    attach(journey, context) {
      adapter.detach(journey.id);
      const detached = new AbortController();
      const { toolName } = context;

      const handle = async (input: unknown, cancelled: AbortSignal) => {
        const from = Date.now();
        // The steps are done by the same code whoever asks: the adapter only passes the call on.
        // The run's id is for the event. The agent has no use for it.
        const { runId, ...result } = await context.perform(
          input,
          AbortSignal.any([cancelled, detached.signal]),
        );
        // Never the message: it can be the site's own, with what the user typed in it.
        const { kind, step } = result.error ?? {};
        context.emit({
          type: 'tool_call',
          ...(runId !== undefined && { runId }),
          toolName,
          channel: name,
          status: result.status,
          ...(result.goal !== undefined && { goal: result.goal }),
          ms: Date.now() - from,
          ...(kind !== undefined && { errorKind: kind }),
          ...(step !== undefined && { stepId: step }),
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
            ? {
                type: 'connection',
                toolName,
                protocol: name,
                ok: true,
                binding: result.binding,
              }
            : {
                type: 'connection',
                toolName,
                protocol: name,
                ok: false,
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
  return adapter;
}
