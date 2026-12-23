import vine from '@vinejs/vine'

const email = vine.string().trim().toLowerCase().email().maxLength(254)
const password = vine.string().maxLength(256)

export const installation = vine.create({ email, password: password.clone().minLength(15) })
export const login = vine.create({ email, password, remember: vine.boolean().optional() })
