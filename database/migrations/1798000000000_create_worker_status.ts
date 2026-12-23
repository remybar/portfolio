import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('worker_status', (table) => {
      table.integer('id').primary()
      table.timestamp('last_seen_at').notNullable()
    })
  }

  async down() {
    this.schema.dropTable('worker_status')
  }
}
