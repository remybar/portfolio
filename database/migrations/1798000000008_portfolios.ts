import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
      ALTER TABLE owners DROP CONSTRAINT owners_id_check;
      CREATE SEQUENCE portfolio_ids START 2;
      ALTER TABLE owners ADD COLUMN domain text UNIQUE, ADD COLUMN invited boolean NOT NULL DEFAULT false;
      ALTER TABLE account_links DROP CONSTRAINT account_links_pkey,
        ADD COLUMN owner_id integer NOT NULL DEFAULT 1 REFERENCES owners(id),
        ADD PRIMARY KEY(owner_id,kind);
      ALTER TABLE collections DROP CONSTRAINT collections_request_id_key,
        ADD COLUMN owner_id integer NOT NULL DEFAULT 1 REFERENCES owners(id),
        ADD UNIQUE(owner_id,request_id), ADD UNIQUE(owner_id,id);
      ALTER TABLE drawings DROP CONSTRAINT drawings_sha256_unique,
        DROP CONSTRAINT drawings_request_id_key,
        ADD COLUMN owner_id integer NOT NULL DEFAULT 1 REFERENCES owners(id),
        ADD UNIQUE(owner_id,sha256), ADD UNIQUE(owner_id,request_id), ADD UNIQUE(owner_id,id),
        ADD FOREIGN KEY(owner_id,group_id) REFERENCES collections(owner_id,id) ON DELETE SET NULL (group_id),
        ADD FOREIGN KEY(owner_id,replacement_for) REFERENCES drawings(owner_id,id);
    `)
  }
  async down() {
    throw new Error('Restaurer la sauvegarde V1 complète hors ligne pour conserver les portfolios.')
  }
}
