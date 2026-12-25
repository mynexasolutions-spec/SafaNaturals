/** Page address made from a name. Names without Latin letters or digits get a short unique address instead. */
export function slugify(text: string, fallbackPrefix = 'item'): string {
  const slug = text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || `${fallbackPrefix}-${Date.now().toString(36)}`
}
