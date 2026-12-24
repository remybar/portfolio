import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('drawings', (table) => {
      table.bigIncrements('id')
      table.string('sha256', 64).notNullable().unique()
      table.string('format').notNullable()
      table.bigInteger('byte_size').notNullable()
      table.date('drawn_on').notNullable().defaultTo(this.raw('CURRENT_DATE'))
      table.enum('medium', ['digital', 'paper']).notNullable().defaultTo('digital')
      table.boolean('is_public').notNullable().defaultTo(false)
      table.boolean('favorite').notNullable().defaultTo(false)
      table.text('title')
      table.text('description')
      table.bigInteger('group_id')
      table.timestamp('created_at').notNullable().defaultTo(this.now())
      table.timestamp('updated_at').notNullable().defaultTo(this.now())
    })
  }

  async down() {
    this.schema.dropTable('drawings')
  }
}
