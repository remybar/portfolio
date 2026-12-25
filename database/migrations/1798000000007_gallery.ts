import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
      CREATE TABLE collections (
        id bigserial PRIMARY KEY, title text NOT NULL, description text, tags text[] NOT NULL DEFAULT '{}',
        favorite boolean NOT NULL DEFAULT false, pinned boolean NOT NULL DEFAULT false,
        is_public boolean NOT NULL DEFAULT false, cover bigint, request_id uuid UNIQUE,
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
      );
      ALTER TABLE drawings
        ADD COLUMN source_id bigint, ADD COLUMN replacement_for bigint UNIQUE REFERENCES drawings(id),
        ADD COLUMN tags text[] NOT NULL DEFAULT '{}', ADD COLUMN pinned boolean NOT NULL DEFAULT false,
        ADD COLUMN position bigint NOT NULL DEFAULT 0, ADD COLUMN deleted_at timestamptz,
        ADD COLUMN request_id uuid UNIQUE, ADD COLUMN replacement_error boolean NOT NULL DEFAULT false,
        ADD CONSTRAINT drawing_group FOREIGN KEY(group_id) REFERENCES collections(id) ON DELETE SET NULL;
      UPDATE drawings SET source_id=id, position=id;
      CREATE INDEX drawing_group_order ON drawings(group_id,position,id);
      CREATE TABLE discarded_files (file_id bigint PRIMARY KEY);
      ALTER TABLE file_jobs ADD COLUMN width integer, ADD COLUMN height integer;
      ALTER TABLE owners ADD COLUMN settings jsonb NOT NULL DEFAULT '{}', ADD COLUMN generation integer NOT NULL DEFAULT 0;
      CREATE TABLE account_links (kind text PRIMARY KEY, digest text UNIQUE NOT NULL, email text, expires_at timestamptz NOT NULL);
    `)
  }
  async down() {
    this.schema.raw(`
      DROP TABLE account_links;
      ALTER TABLE owners DROP COLUMN settings, DROP COLUMN generation;
      ALTER TABLE file_jobs DROP COLUMN width, DROP COLUMN height;
      ALTER TABLE drawings DROP CONSTRAINT drawing_group, DROP COLUMN source_id, DROP COLUMN replacement_for,
        DROP COLUMN tags, DROP COLUMN pinned, DROP COLUMN position, DROP COLUMN deleted_at,
        DROP COLUMN request_id, DROP COLUMN replacement_error;
      DROP TABLE collections, discarded_files;
    `)
  }
}
