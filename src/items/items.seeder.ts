import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import { DATABASE_POOL } from '../database/database.module';

const DEFAULT_SEED_TARGET = 50_000;

@Injectable()
export class ItemsSeeder implements OnModuleInit {
  private readonly logger = new Logger(ItemsSeeder.name);

  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async onModuleInit() {
    await this.ensureTableExists();
    await this.ensureSeedData();
  }

  private async ensureTableExists() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS items (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Create indexes for optimization
    // Note: id is already indexed as PRIMARY KEY, so we skip idx_items_id
    await this.pool.query(`
      CREATE INDEX IF NOT EXISTS idx_items_created_at ON items(created_at);
    `);
    
    // Analyze table for query planner optimization (helps PostgreSQL choose best query plan)
    await this.pool.query(`ANALYZE items;`);
  }

  private async ensureSeedData() {
    const target = Number(process.env.ITEMS_SEED_TARGET ?? DEFAULT_SEED_TARGET);
    if (!Number.isFinite(target) || target <= 0) {
      this.logger.warn(`Invalid ITEMS_SEED_TARGET value: ${target}. Skipping seeding.`);
      return;
    }

    const { rows } = await this.pool.query<{ count: string }>('SELECT COUNT(*)::int as count FROM items;');
    const currentCount = Number(rows[0]?.count ?? 0);
    const missing = Math.max(target - currentCount, 0);

    if (missing === 0) {
      this.logger.log(`Items table already has ${currentCount} records. Seeding skipped.`);
      return;
    }

    this.logger.log(`Seeding ${missing} items to reach ${target} total records.`);
    await this.pool.query(
      `
        INSERT INTO items (name, created_at)
        SELECT CONCAT('Seed item ', idx + $1), NOW() - (idx || ' seconds')::interval
        FROM generate_series(1, $2) AS s(idx);
      `,
      [currentCount, missing],
    );
  }
}


