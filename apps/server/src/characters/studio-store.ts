import type { HeroStudioReply } from '@ltw/contracts';
import type pg from 'pg';
import type { BackstoryRecord, NoteStore } from '../notes/note-store.ts';

export interface StudioKey {
  campaign: string;
  actor: string;
  id: string;
}
export interface StudioEntry extends StudioKey {
  draft: string;
  kind: 'words' | 'portrait' | 'creation';
  digest: string;
  result: HeroStudioReply | null;
  hash: string | null;
  created: number;
}
export interface StudioStore {
  claim(entry: StudioEntry): Promise<boolean>;
  get(key: StudioKey): Promise<StudioEntry | null>;
  finish(key: StudioKey, result: HeroStudioReply, hash?: string): Promise<void>;
  portrait(campaign: string, hero: string): Promise<string | null>;
  accept(record: BackstoryRecord, hash: string | null): Promise<void>;
  forgetOwner(campaign: string, actor: string): Promise<void>;
}
const keyOf = (key: StudioKey) => [key.campaign, key.actor, key.id].join('\n');
export class MemoryStudio implements StudioStore {
  private readonly requests = new Map<string, StudioEntry>();
  private readonly editions = new Map<string, string | null>();
  private readonly notes: NoteStore;
  constructor(notes: NoteStore) {
    this.notes = notes;
  }
  claim(entry: StudioEntry) {
    const key = keyOf(entry);
    if (this.requests.has(key)) return Promise.resolve(false);
    this.requests.set(key, { ...entry });
    return Promise.resolve(true);
  }
  get(key: StudioKey) {
    return Promise.resolve(this.requests.get(keyOf(key)) ?? null);
  }
  finish(key: StudioKey, result: HeroStudioReply, hash: string | null = null) {
    const entry = this.requests.get(keyOf(key));
    if (entry && !entry.result) Object.assign(entry, { result, hash });
    return Promise.resolve();
  }
  forgetOwner(campaign: string, actor: string) {
    for (const [key, entry] of this.requests) {
      if (entry.campaign === campaign && entry.actor === actor) this.requests.delete(key);
    }
    return Promise.resolve();
  }
  portrait(campaign: string, hero: string) {
    return Promise.resolve(this.editions.get(campaign + '\n' + hero) ?? null);
  }
  async accept(record: BackstoryRecord, hash: string | null) {
    const key = record.campaignId + '\n' + record.characterId;
    if (this.editions.has(key)) return;
    this.editions.set(key, hash);
    try {
      if (record.body) await this.notes.writeBackstory(record);
    } catch (error) {
      this.editions.delete(key);
      throw error;
    }
  }
}
export class PostgresStudio implements StudioStore {
  private readonly pool: pg.Pool;
  constructor(pool: pg.Pool) {
    this.pool = pool;
  }
  async claim(entry: StudioEntry) {
    const r = await this.pool.query(
      'INSERT INTO ltw_hero_studio_requests(campaign_id,actor_id,request_id,creation_id,kind,digest) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING',
      [entry.campaign, entry.actor, entry.id, entry.draft, entry.kind, entry.digest],
    );
    return r.rowCount === 1;
  }
  async get(key: StudioKey) {
    const r = await this.pool.query<StudioEntry>(
      'SELECT campaign_id AS campaign, actor_id AS actor, request_id AS id, creation_id AS draft, kind,digest,result,content_hash AS hash, (extract(epoch from created_at)*1000)::double precision AS created FROM ltw_hero_studio_requests WHERE campaign_id=$1 AND actor_id=$2 AND request_id=$3',
      [key.campaign, key.actor, key.id],
    );
    return r.rows[0] ?? null;
  }
  async finish(key: StudioKey, result: HeroStudioReply, hash: string | null = null) {
    await this.pool.query(
      'UPDATE ltw_hero_studio_requests SET result=$4, content_hash=$5 WHERE campaign_id=$1 AND actor_id=$2 AND request_id=$3 AND result IS NULL',
      [key.campaign, key.actor, key.id, JSON.stringify(result), hash],
    );
  }
  async forgetOwner(campaign: string, actor: string) {
    await this.pool.query(
      'DELETE FROM ltw_hero_studio_requests WHERE campaign_id=$1 AND actor_id=$2',
      [campaign, actor],
    );
  }
  async portrait(campaign: string, hero: string) {
    const r = await this.pool.query<{ content_hash: string | null }>(
      'SELECT content_hash FROM ltw_hero_editions WHERE campaign_id=$1 AND character_id=$2',
      [campaign, hero],
    );
    return r.rows[0]?.content_hash ?? null;
  }
  async accept(record: BackstoryRecord, hash: string | null) {
    const db = await this.pool.connect();
    try {
      await db.query('BEGIN');
      const first = await db.query(
        'INSERT INTO ltw_hero_editions(campaign_id,character_id,content_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
        [record.campaignId, record.characterId, hash],
      );
      if (first.rowCount === 1 && record.body)
        await db.query(
          'INSERT INTO ltw_backstories(campaign_id,character_id,body,written_by,updated_at) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',
          [record.campaignId, record.characterId, record.body, record.writtenBy, record.updatedAt],
        );
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    } finally {
      db.release();
    }
  }
}
