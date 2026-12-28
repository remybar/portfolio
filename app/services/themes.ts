export const themes = [{ id: 'yoru', name: 'Yoru', thumbnail: '/themes/yoru.svg' }]
export function themeFor(id: unknown) {
  return themes.find((theme) => theme.id === id) ?? themes[0]
}
