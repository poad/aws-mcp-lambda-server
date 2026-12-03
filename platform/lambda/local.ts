import { Logger } from '@aws-lambda-powertools/logger';
import { Hono, Env } from 'hono';
import { BlankSchema } from 'hono/types';
const logger = new Logger();
import { z } from 'zod';

export const main = async (app: Hono<Env, BlankSchema, '/'>) => {
  // 0 と well-known ポートはこのアプリの仕様として許可しない
  const portSchema = z.coerce.number().int().min(1024).max(65535).default(8080);
  const parsePort = (value: string | undefined): number => {
    const result = portSchema.safeParse(value);
    if (!result.success) {
      logger.warn(
        `無効または要件で許可されていないポート値: ${result.error.issues[0].message} (デフォルト: 8080に設定)`,
      );
      return 8080;
    }
    return result.data;
  };

  const { serve } = await import('@hono/node-server');

  const port = parsePort(process.env.PORT);

  try {
    const server = serve(
      {
        fetch: app.fetch,
        port,
      },
      (info) => {
        logger.info(`MCP サーバーがポート ${info.port} でリッスン中`);
      },
    );
    // Graceful shutdown
    const shutdown = () => {
      logger.info('サーバーをシャットダウンしています...');
      const shutdownTimeout = setTimeout(() => {
        logger.warn('シャットダウンがタイムアウトしました。強制終了します。');
        process.exit(1);
      }, 5000); // 5秒のタイムアウト

      server.close(() => {
        clearTimeout(shutdownTimeout);
        logger.info('サーバーが正常にシャットダウンされました');
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    logger.error('サーバーのセットアップに失敗しました:', { error });
    process.exit(1);
  }
};
