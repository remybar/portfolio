import { BaseSchema } from '@adonisjs/lucid/schema'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import env from '#start/env'

export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
    ALTER TABLE file_jobs ADD COLUMN preview_bytes bigint NOT NULL DEFAULT 0,
      ADD COLUMN retry_at timestamptz;
    ALTER TABLE worker_status ADD COLUMN last_owner integer;
    CREATE TABLE upload_reservations(owner_id integer REFERENCES owners(id), key uuid,
      bytes bigint NOT NULL CHECK(bytes>0),expires_at timestamptz NOT NULL, PRIMARY KEY(owner_id,key));
    CREATE TABLE storage_alerts(threshold integer PRIMARY KEY, delivery_id uuid DEFAULT gen_random_uuid(), message text NOT NULL, sent_at timestamptz);
  `)
    this.defer(async (db) => {
      const files = await db.from('file_jobs').whereNotNull('preview_key')
      for (const file of files) {
        let bytes = 0
        for (const size of [200, 600, 1920, 3840]) {
          const info = await stat(
            join(
              env.get('PRIVATE_STORAGE'),
              'previews',
              file.file_id,
              file.preview_key,
              size + '.webp'
            )
          )
          bytes += info.size
        }
        await db.from('file_jobs').where('file_id', file.file_id).update({ preview_bytes: bytes })
      }
    })
  }
  async down() {
    this.schema.raw(
      'DROP TABLE storage_alerts,upload_reservations; ALTER TABLE worker_status DROP COLUMN last_owner; ALTER TABLE file_jobs DROP COLUMN retry_at,DROP COLUMN preview_bytes'
    )
  }
}
