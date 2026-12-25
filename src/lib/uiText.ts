import { UI_TEXT_GROUPS } from '@/constants/uiTexts'

/**
 * Buttons, labels and short messages. The code writes tx('Add to Cart'); the admin can replace any of them in
 * Admin > Website Pages > Buttons & Labels. Only the replaced ones are stored, keyed by the original text.
 */
export type UiText = Record<string, string>

const KNOWN = new Set(UI_TEXT_GROUPS.flatMap((group) => group.texts))

export function cleanUiText(input: unknown): UiText {
  if (!input || typeof input !== 'object') return {}
  const result: UiText = {}
  for (const [original, text] of Object.entries(input)) {
    if (!KNOWN.has(original) || typeof text !== 'string') continue
    const clean = text.trim().slice(0, 500)
    if (clean && clean !== original) result[original] = clean
  }
  return result
}

export const makeT = (texts: UiText) => (original: string) => texts[original] ?? original
