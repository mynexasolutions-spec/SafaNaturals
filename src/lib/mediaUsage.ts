import { createAdminClient } from '@/lib/supabase/admin'

/** Every table whose rows can hold the address of an image. A new table with images must be added here. */
const TABLES = ['site_content', 'products', 'product_images', 'categories', 'hero_slides', 'recipes', 'blog_posts', 'reels', 'announcements', 'global_faqs']
const PAGE = 1000

/** Decodes each %XX run on its own: a plain "100% pure" in a text must not stop the image links from being decoded. */
function decode(text: string) {
  return text.replace(/(?:%[0-9a-f]{2})+/gi, (part) => {
    try {
      return decodeURIComponent(part)
    } catch {
      return part
    }
  })
}

/**
 * Tells for an ImageKit file path whether the saved content uses it, hidden products and pages included.
 * Throws when a table cannot be read: an image in use must never look unused, because unused ones can be deleted.
 */
export async function loadMediaUsage(): Promise<(filePath: string) => boolean> {
  const admin = createAdminClient()

  const texts = await Promise.all(
    TABLES.map(async (table) => {
      let text = ''
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await admin.from(table).select('*').order(table === 'site_content' ? 'key' : 'id').range(from, from + PAGE - 1)
        if (error) throw new Error(`${table}: ${error.message}`)
        text += JSON.stringify(data)
        if (data.length < PAGE) return text
      }
    })
  )

  const saved = texts.join('\n')
  const decoded = decode(saved)
  return (filePath) => saved.includes(filePath) || decoded.includes(filePath) || saved.includes(encodeURI(filePath))
}
