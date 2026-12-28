import { AsyncLocalStorage } from 'node:async_hooks'
import env from '#start/env'

export const primary = new URL(env.get('APP_URL'))
export const portfolio = new AsyncLocalStorage<{ id: number; origin: string }>()
export function currentPortfolio() {
  const value = portfolio.getStore()
  if (!value) throw new Error('Domaine non résolu')
  return value
}
export const ownerId = () => currentPortfolio().id
