import { Injectable } from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';

export interface ArticleRow {
  id: number;
  title: string;
  body: string;
  status: 'draft' | 'published';
  created_at: string;
  updated_at: string;
}

/**
 * Stands in for PostgreSQL until the tests get a real one. Every call is one round trip: it takes
 * a few milliseconds, and what it does to the rows is atomic, as a single SQL statement is.
 */
@Injectable()
export class ArticlesRepository {
  private readonly rows = new Map<number, ArticleRow>();
  private nextId = 1;

  async insert(values: Pick<ArticleRow, 'title' | 'body'>): Promise<ArticleRow> {
    await sleep(3);
    const now = new Date().toISOString();
    const row: ArticleRow = { id: this.nextId++, ...values, status: 'draft', created_at: now, updated_at: now };
    this.rows.set(row.id, row);
    return { ...row };
  }

  async findById(id: number): Promise<ArticleRow | undefined> {
    await sleep(3);
    const row = this.rows.get(id);
    return row && { ...row };
  }

  async findPage(offset: number, limit: number): Promise<[ArticleRow[], number]> {
    await sleep(3);
    return [[...this.rows.values()].slice(offset, offset + limit), this.rows.size];
  }

  /** UPDATE articles SET title = $2, body = $3, status = $4, updated_at = now() WHERE id = $1 RETURNING * */
  async save(row: ArticleRow): Promise<ArticleRow> {
    await sleep(3);
    const saved = { ...row, updated_at: new Date().toISOString() };
    this.rows.set(row.id, saved);
    return { ...saved };
  }
}
