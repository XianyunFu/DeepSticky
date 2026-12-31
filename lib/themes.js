/**
 * DeepSticky v0.3 theme catalogue.
 *
 * Only colours live here. Paper grain, stickers and background textures are
 * deliberately not part of this release; the settings panel shows them as
 * "coming soon". A theme is global: every note maps to the same six-colour
 * slot of the active theme.
 */
export const DEFAULT_THEME_ID = 'rainbow'

export const THEMES = Object.freeze([
  Object.freeze({ id: 'rainbow', name: '彩虹糖', nameEn: 'Rainbow Candy', colors: Object.freeze(['#FFE066', '#FFB3C6', '#A8E6CF', '#C5F0A4', '#DCC6F5', '#A9D6F5']) }),
  Object.freeze({ id: 'deepsea', name: '深海玻璃', nameEn: 'Deep Sea Glass', colors: Object.freeze(['#1B3A5F', '#2A9D8F', '#89C2D9', '#EAF6FB', '#FFB4A2', '#E9C46A']) }),
  Object.freeze({ id: 'sakura', name: '樱花奶白', nameEn: 'Sakura Cream', colors: Object.freeze(['#FFD6E0', '#FFF8EE', '#C7D8EA', '#CDEAC0', '#E3D0F5', '#FFD8B8']) }),
  Object.freeze({ id: 'court', name: '暗夜宫廷', nameEn: 'Midnight Court', colors: Object.freeze(['#7B2D43', '#4A306D', '#22304A', '#E8B4B8', '#D9DEE8', '#E9C97E']) }),
  Object.freeze({ id: 'macaron', name: '马卡龙', nameEn: 'Macaron', colors: Object.freeze(['#FFC8DD', '#FDFFB6', '#CAFFBF', '#9BF6FF', '#BDB2FF', '#FFD6A5']) }),
  Object.freeze({ id: 'maple', name: '秋日枫糖', nameEn: 'Autumn Maple', colors: Object.freeze(['#D97D54', '#E9B44C', '#C8A88A', '#A3B18A', '#B5654D', '#F2E3C9']) }),
  Object.freeze({ id: 'glacier', name: '冰川薄荷', nameEn: 'Glacier Mint', colors: Object.freeze(['#BDE0FE', '#B9FBC0', '#CDB4DB', '#F8F9FA', '#A2D2FF', '#FFC8DD']) }),
  Object.freeze({ id: 'gray', name: '高级灰', nameEn: 'Premium Gray', colors: Object.freeze(['#343A40', '#6C757D', '#ADB5BD', '#F1FAEE', '#457B9D', '#9D0208']) }),
])

export const THEME_BY_ID = new Map(THEMES.map((theme) => [theme.id, theme]))

/** v0.1 stored paper names; keep their original base colours when migrating old notebooks. */
export const LEGACY_COLOR_HEX = Object.freeze({
  yellow: '#FFEE78',
  pink: '#FFABC2',
  aqua: '#97E6F1',
  mint: '#A8EDB6',
  lavender: '#C6B3FF',
  peach: '#FFBD82',
})

export const COLOR_SLOT_COUNT = 6

/**
 * Identify which of the six global colours a stored hex represents, even when
 * it came from a legacy v0.1 notebook or a different theme in an older v0.2
 * file. Returns null only for a colour this catalogue has never issued.
 */
export function colorSlotForHex(input, preferredThemeId) {
  if (typeof input !== 'string') return null
  const value = input.trim()
  const upper = value.toUpperCase()
  const legacyNames = Object.keys(LEGACY_COLOR_HEX)
  if (legacyNames.includes(value)) return legacyNames.indexOf(value)
  const legacyHexIndex = legacyNames.map((name) => LEGACY_COLOR_HEX[name]).indexOf(upper)
  if (legacyHexIndex >= 0) return legacyHexIndex
  // One hex is shared by two themes (#FFC8DD: Macaron 0, Glacier Mint 5).
  // During migration the note's previous active theme disambiguates it.
  const preferred = THEME_BY_ID.get(preferredThemeId)
  if (preferred) {
    const own = preferred.colors.indexOf(upper)
    if (own >= 0) return own
  }
  for (const theme of THEMES) {
    const index = theme.colors.indexOf(upper)
    if (index >= 0) return index
  }
  return null
}

export function themeById(id) {
  return THEME_BY_ID.get(id) || THEME_BY_ID.get(DEFAULT_THEME_ID)
}

/**
 * Automatic ink for a paper colour. Perceived-dark papers (relative luminance
 * below 0.28) carry white text; all lighter papers carry warm near-black ink.
 */
export function inkForHex(hex) {
  const value = String(hex || '').replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return { mode: 'light-ink', color: '#1F1B16' }
  const channels = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
  const linear = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
  return luminance < 0.28 ? { mode: 'light-ink', color: '#FFFFFF' } : { mode: 'dark-ink', color: '#1F1B16' }
}
