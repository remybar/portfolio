import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { DbRememberMeTokensProvider } from '@adonisjs/auth/session'
import hash from '@adonisjs/core/services/hash'
import { BaseModel, column } from '@adonisjs/lucid/orm'

export default class Owner extends withAuthFinder(hash)(BaseModel) {
  static rememberMeTokens = DbRememberMeTokensProvider.forModel(Owner)

  @column({ isPrimary: true })
  declare id: number

  @column({ serializeAs: null })
  declare generation: number

  @column()
  declare email: string

  @column({ serializeAs: null })
  declare password: string
}
