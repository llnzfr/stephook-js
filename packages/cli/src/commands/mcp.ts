import type { Context } from '../context';

/**
 * Serves the MCP tools over stdin and stdout. It returns at once, and the process runs until the
 * client closes stdin. stdout carries the protocol, so nothing else is printed there: notes go to
 * stderr.
 */
export async function mcp(ctx: Context, version: string): Promise<number> {
  // The server and its SDK load only here, so other commands start as fast as before.
  const { createServer, signedInAs } = await import('../mcp/server');
  const { serveStdio } = await import('@modelcontextprotocol/server/stdio');
  serveStdio(() => createServer(ctx, version), {
    onerror: (error) => ctx.err(`stephook mcp: ${error.message}`),
  });
  ctx.err(`StepHook MCP server ${version} on stdio, ${await signedInAs(ctx)}.`);
  return 0;
}
