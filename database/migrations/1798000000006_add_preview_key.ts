import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    // Avant P05, « available » indiquait seulement une lecture réussie.
    this.schema.raw(`UPDATE file_jobs SET state = 'pending', attempts = 0,
      claimed_at = NULL, byte_size = NULL WHERE state = 'available'`)
    this.schema.alterTable('file_jobs', (table) => {
      table.uuid('preview_key')
      table.check(
        "(state = 'available') = (preview_key IS NOT NULL)",
        [],
        'file_jobs_available_previews'
      )
    })
  }

  async down() {
    this.schema.alterTable('file_jobs', (table) => table.dropColumn('preview_key'))
  }
}
