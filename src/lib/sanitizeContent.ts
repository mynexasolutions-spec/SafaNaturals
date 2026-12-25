import { isHomeIconName } from '@/lib/homeIconNames'

const MAX_TEXT_LENGTH = 1200
/** Fields that hold several paragraphs, or a list with one entry per line */
const PAGE_TEXT_KEYS = new Set(['body', 'ingredients', 'steps'])
const MAX_PAGE_TEXT_LENGTH = 12000
/** Safety cap only: lists (photos, slides…) can hold this many items. */
export const MAX_LIST_ITEMS = 100

const isLinkKey = (key: string) => /(link|href)$/i.test(key)
const isImageKey = (key: string) => /^(src|image)$|Image$/.test(key)
const isIconKey = (key: string) => key === 'icon'

/** Internal paths and http(s) links only; anything else (javascript:, data:, //evil) is dropped. */
function safeLink(value: string) {
  if (value === '') return ''
  if (value.startsWith('/') && !value.startsWith('//')) return value
  if (/^https?:\/\//i.test(value)) return value
  return ''
}

/** Images must come from the site itself or from ImageKit (the only remote host next/image allows). */
function safeImage(value: string, fallback: string) {
  if (value.startsWith('/') && !value.startsWith('//')) return value
  if (/^https:\/\/ik\.imagekit\.io\//i.test(value)) return value
  return fallback
}

/**
 * Coerces `input` into the same shape and types as `template` (the matching default):
 * unknown keys are dropped, wrong types fall back to the default, text is trimmed and length-limited,
 * links and image URLs are validated, and lists keep their item shape.
 */
export function sanitizeLike<T>(input: unknown, template: T, key = ''): T {
  if (typeof template === 'string') {
    const text = typeof input === 'string' ? input.trim().slice(0, PAGE_TEXT_KEYS.has(key) ? MAX_PAGE_TEXT_LENGTH : MAX_TEXT_LENGTH) : template
    if (isLinkKey(key)) return safeLink(text) as T
    if (isImageKey(key)) return safeImage(text, template) as T
    if (isIconKey(key)) return (isHomeIconName(text) ? text : template) as T
    return text as T
  }

  if (typeof template === 'boolean') {
    return (typeof input === 'boolean' ? input : template) as T
  }

  if (typeof template === 'number') {
    return (typeof input === 'number' && Number.isFinite(input) ? input : template) as T
  }

  if (Array.isArray(template)) {
    if (!Array.isArray(input)) return template
    const itemTemplate = template[0]
    if (itemTemplate === undefined) return [] as T
    return input.slice(0, MAX_LIST_ITEMS).map((item) => sanitizeLike(item, itemTemplate, key)) as T
  }

  if (template && typeof template === 'object') {
    const source = input && typeof input === 'object' ? (input as Record<string, unknown>) : {}
    const out: Record<string, unknown> = {}
    for (const [childKey, childTemplate] of Object.entries(template as Record<string, unknown>)) {
      out[childKey] = sanitizeLike(source[childKey], childTemplate, childKey)
    }
    return out as T
  }

  return template
}
