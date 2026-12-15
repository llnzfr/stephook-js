/**
 * The WebMCP driver's place: its own chunk, loaded only when a journey exposes it. It registers no
 * tool yet.
 */
import type { AgentDriver } from '../seams';

export const driver: AgentDriver = {
  name: 'webmcp',
  attach() {},
  detach() {},
};
