import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('file_jobs', (table) => {
      table.bigInteger('file_id').primary()
      table
        .enum('state', ['pending', 'processing', 'available', 'failed'])
        .notNullable()
        .defaultTo('pending')
      table.smallint('attempts').notNullable().defaultTo(0)
      table.timestamp('claimed_at')
      table.bigInteger('byte_size')
      table.check('attempts BETWEEN 0 AND 3')
      table.check("(state = 'available') = (byte_size IS NOT NULL)")
      table.index(['state', 'file_id'])
    })
  }

  async down() {
    this.schema.dropTable('file_jobs')
  }
}
