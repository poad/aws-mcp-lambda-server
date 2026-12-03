import weather from './tools/WeatherTool.js';
import { Logger } from '@aws-lambda-powertools/logger';
import { handle } from '@hono/aws-lambda';
import { McpServer } from '@modelcontextprotocol/server';
import { createHonoApp } from 'aws-lambda-mcp-server';
import { z } from 'zod';

const logger = new Logger();

const createMcpServer = (): McpServer => {
  const server = new McpServer({
    name: 'WeatherTools',
    version: '0.1.0',
  });

  server.registerTool(
    'weather',
    {
      description: '街の天気予報を取得します',
      inputSchema: { city: z.string().describe('街の名前') },
    },
    weather,
  );
  return server;
};

const app = createHonoApp(createMcpServer);

// Lambda handler
export const handler = handle(app);

// 以下、ローカルサーバー向けコード

if (!process.env.AWS_LAMBDA_FUNCTION_NAME) {
  const { main } = await import('./local.js');

  main(app).catch((err) => {
    logger.error('error', { error: err });
    process.exit(1);
  });
}
