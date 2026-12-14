/**
 * Text that settings and experiments can change. A plain string serves both targets; the object
 * gives a target its own wording. A target without its own wording uses `default`.
 */
export type KeyedText =
  | string
  | {
      default: string;
      /** Shown on the page, to every visitor. */
      markup?: string;
      /** Read by the agent only, in tool descriptions and results. */
      webmcp?: string;
    };
