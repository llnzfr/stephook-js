/** The WebMCP driver: its own chunk, loaded only when a journey exposes it. */
import { createDriver } from '../driver';
import { createWebMcpConnection } from './connection';

export const driver = createDriver('webmcp', createWebMcpConnection());
