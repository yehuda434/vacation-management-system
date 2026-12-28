import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { initializeDatabase } from '../config/db.js';
import { createVacationMcpServer } from './vacationMcpServer.js';

async function main(): Promise<void> {
  await initializeDatabase(5, 1000);
  const server = createVacationMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('[MCP Stdio Server] Fatal error:', err);
  process.exit(1);
});
