const palettes = [
  { id: 'yoru', name: 'Yoru', mode: 'dark' },
  { id: 'kintsugi', name: 'Kintsugi', mode: 'dark' },
  { id: 'kazan', name: 'Kazan', mode: 'dark' },
  { id: 'shinrin', name: 'Shinrin', mode: 'dark' },
  { id: 'denki', name: 'Denki', mode: 'dark' },
  { id: 'ume', name: 'Ume', mode: 'dark' },
  { id: 'sumi', name: 'Sumi', mode: 'light' },
  { id: 'sora', name: 'Sora', mode: 'light' },
  { id: 'matcha', name: 'Matcha', mode: 'light' },
  { id: 'koma', name: 'Koma', mode: 'light' },
  { id: 'mikan', name: 'Mikan', mode: 'light' },
] as const

export const themes = palettes.map((theme) => ({
  ...theme,
  thumbnail: `/themes/${theme.id}.svg`,
}))

export function themeFor(id: unknown) {
  return themes.find((theme) => theme.id === id) ?? themes[0]
}
