/** What agents see of a journey: one tool, its texts resolved, and the shape of its answers. */
import {
  collectArgs,
  collectResults,
  stepErrorKinds,
  stepId,
  walkSteps,
  type JourneyData,
  type JsonSchema,
  runGoals,
  type RunGoal,
  type RunPath,
  type StepErrorKind,
} from '@stephook/protocol';
import type { DriverContext } from '../seams';
import type { AgentTool } from './connection';

/**
 * How a call ended.
 *
 * - A path (`completed`, `declined`, `abandoned` or `failed`): the run is over, and `goal` says
 *   whether its goal was met.
 * - `waiting_for_person`: the run is at the site's own confirmation. Call again to go on.
 * - `rejected`: the site refused a value. Call again with a corrected one.
 * - `not_run`: the call did nothing more than `error` says.
 */
export type CallStatus = RunPath | 'waiting_for_person' | 'rejected' | 'not_run';

const statuses: readonly CallStatus[] = [
  'completed',
  'waiting_for_person',
  'rejected',
  'failed',
  'declined',
  'abandoned',
  'not_run',
];

/** Beside the step errors: the arguments were wrong, another call is running, or it was cancelled. */
const callErrorKinds = ['invalid_arguments', 'not_started', 'busy', 'cancelled'] as const;

export type CallErrorKind = StepErrorKind | (typeof callErrorKinds)[number];

export interface CallError {
  kind: CallErrorKind;
  /** The step the run is at. */
  step?: string;
  /** The argument to correct. */
  argument?: string;
  /** For the agent. When the site refused a value, the site's own words. */
  message: string;
}

/** What an agent gets back, for every call. */
export interface CallResult {
  status: CallStatus;
  /** Whether the journey's goal was met, once the run is over. */
  goal?: RunGoal;
  /** What to do next, or what the person has to do. */
  message?: string;
  /** The `read` values so far, by step id. */
  results?: Record<string, unknown>;
  /** The `report` fields of the goal's response. */
  report?: Record<string, unknown>;
  error?: CallError;
  /** Every field the page marks as wrong, when there are several. */
  fields?: { argument: string; message: string }[];
}

const text = { type: 'string' };

/** A schema as written in the journey. Agents need a description of everything: the id is the last resort. */
function describe(properties: Record<string, JsonSchema>): Record<string, JsonSchema> {
  return Object.fromEntries(
    Object.entries(properties).map(([id, schema]) => [
      id,
      { ...schema, description: schema.description ?? schema.title ?? id.replaceAll('-', ' ') },
    ]),
  );
}

export function describeTool(journey: JourneyData, context: DriverContext): AgentTool {
  const args = collectArgs(journey);
  const results = collectResults(journey);
  const steps = [...walkSteps(journey.steps)];
  return {
    name: context.toolName,
    ...(journey.title !== undefined && { title: journey.title }),
    description: context.toolDescription(),
    inputSchema: { ...args, properties: describe(args.properties) },
    outputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: statuses,
          description:
            'completed: the steps are done, and goal says whether the task succeeded. waiting_for_person or rejected: follow the message, then call again. Any other: the task is not done.',
        },
        goal: {
          type: 'string',
          enum: runGoals,
          description:
            'Once the task is over. met: the site confirmed it. not_met: the site refused it. unknown: the site gave no sign.',
        },
        message: { ...text, description: 'What to do next, or what the person has to do.' },
        results: {
          type: 'object',
          description: 'What the page showed.',
          properties: describe(results.properties),
        },
        report: { type: 'object', description: "Details of the site's answer." },
        error: {
          type: 'object',
          description: 'What went wrong.',
          properties: {
            kind: { type: 'string', enum: [...stepErrorKinds, ...callErrorKinds] },
            step: text,
            argument: text,
            message: text,
          },
          required: ['kind', 'message'],
        },
        fields: {
          type: 'array',
          description: 'Each argument the site refused, with its message.',
          items: {
            type: 'object',
            properties: { argument: text, message: text },
            required: ['argument', 'message'],
          },
        },
      },
      required: ['status'],
    },
    consequential: steps.some(
      (step) => step.confirm !== undefined && context.confirmRequired(stepId(step)).value,
    ),
    untrustedContent: true,
  };
}
