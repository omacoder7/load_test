import { Global, Inject, Injectable, Module, OnApplicationShutdown } from '@nestjs/common';
import { Pool } from 'pg';

export const DATABASE_POOL = Symbol('DATABASE_POOL');

const DEFAULT_DATABASE_URL = 'postgres://postgres:postgres@localhost:5432/postgres';

@Injectable()
class DatabaseShutdownHook implements OnApplicationShutdown {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async onApplicationShutdown() {
    await this.pool.end();
  }
}

@Global()
@Module({
  providers: [
    {
      provide: DATABASE_POOL,
      useFactory: async () => {
        const pool = new Pool({
          connectionString: process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL,
          max: parseInt(process.env.DB_POOL_MAX ?? '100', 10), // Increased for high load (50000 requests)
          min: parseInt(process.env.DB_POOL_MIN ?? '10', 10), // Increased minimum connections
          idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT ?? '30000', 10),
          connectionTimeoutMillis: parseInt(process.env.DB_POOL_CONNECTION_TIMEOUT ?? '10000', 10), // Increased to 10 seconds
          statement_timeout: parseInt(process.env.DB_STATEMENT_TIMEOUT ?? '30000', 10), // 30 seconds query timeout
          query_timeout: parseInt(process.env.DB_QUERY_TIMEOUT ?? '30000', 10),
        });

        await pool.query('SELECT 1;');
        return pool;
      },
    },
    DatabaseShutdownHook,
  ],
  exports: [DATABASE_POOL],
})
export class DatabaseModule {}


