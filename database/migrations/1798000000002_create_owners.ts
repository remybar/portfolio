import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('owners', (table) => {
      table.integer('id').primary()
      table.check('id = 1')
      table.string('email', 254).notNullable()
      table.text('password').notNullable()
    })
  }

  async down() {
    this.schema.dropTable('owners')
  }
}
