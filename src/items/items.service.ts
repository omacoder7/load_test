import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { DATABASE_POOL } from '../database/database.module';

export type Item = {
  id: number;
  name: string;
  created_at: string;
};

type ItemRow = {
  id: number;
  name: string;
  created_at: Date;
};

// Simple in-memory cache with TTL
interface CacheEntry {
  data: Item[];
  timestamp: number;
}

@Injectable()
export class ItemsService {
  private readonly logger = new Logger(ItemsService.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly CACHE_TTL = 5000; // 5 seconds cache
  private readonly MAX_CACHE_SIZE = 1000; // Maximum cache entries

  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async findAll(limit: number, offset: number): Promise<Item[]> {
    const cacheKey = `${limit}:${offset}`;
    
    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      // Optimized query: use index-only scan when possible
      // For large offsets, we use a more efficient approach
      let result;
      
      if (offset > 10000) {
        // For very large offsets, use a subquery approach (more efficient)
        result = await this.pool.query<ItemRow>(
          `SELECT id, name, created_at
           FROM items
           WHERE id >= (SELECT id FROM items ORDER BY id LIMIT 1 OFFSET $2)
           ORDER BY id
           LIMIT $1`,
          [limit, offset],
        );
      } else {
        // Standard query for smaller offsets
        result = await this.pool.query<ItemRow>(
          `SELECT id, name, created_at
           FROM items
           ORDER BY id
           LIMIT $1 OFFSET $2`,
          [limit, offset],
        );
      }

      const items = result.rows.map((row) => ({
        id: row.id,
        name: row.name,
        created_at: row.created_at.toISOString(),
      }));

      // Update cache (with size limit)
      if (this.cache.size >= this.MAX_CACHE_SIZE) {
        // Remove oldest entry
        const firstKey = this.cache.keys().next().value;
        this.cache.delete(firstKey);
      }
      this.cache.set(cacheKey, {
        data: items,
        timestamp: Date.now(),
      });

      return items;
    } catch (error) {
      this.logger.error(`Error fetching items: ${error.message}`, error.stack);
      throw error;
    }
  }
}
