/** The WebMCP adapter: its own chunk, loaded only when a journey exposes it. */
import { createAdapter } from '../adapter';
import { createWebMcpConnection } from './connection';

export const adapter = createAdapter('webmcp', createWebMcpConnection());
