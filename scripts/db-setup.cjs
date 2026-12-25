/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * npm run db:setup
 *
 * 1. Runs supabase/complete_schema.sql (tables, indexes, access rules)
 * 2. Uploads public/images/safa to the ImageKit folder /safanaturals/site
 * 3. Adds the starting content from src/constants and src/lib: products, categories, pages, recipes, blog…
 *
 * Safe to run again: images that are already uploaded are reused, and rows or sections that exist are never changed.
 */
const fs = require('fs')
const path = require('path')
const Module = require('module')
const ts = require('typescript')

const root = path.join(__dirname, '..')
require('dotenv').config({ path: path.join(root, '.env'), quiet: true })

// Lets this script read the TypeScript files that hold the starting content
const resolve = Module._resolveFilename
Module._resolveFilename = function (request, ...rest) {
  return resolve.call(this, request.startsWith('@/') ? path.join(root, 'src', request.slice(2)) : request, ...rest)
}
require.extensions['.ts'] = (module, file) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  })
  module._compile(outputText, file)
}

const { Client } = require('pg')
const ImageKit = require('imagekit')
const { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } = require('../src/constants/fallbackProducts.ts')
const { BLOG_POSTS, RECIPES } = require('../src/constants/journal.ts')
const { START_ANNOUNCEMENT, START_FAQS, START_HERO_SLIDES } = require('../src/constants/startContent.ts')
const { HOME_DEFAULTS } = require('../src/lib/homeContent.ts')
const { SITE_DEFAULTS } = require('../src/lib/siteContent.ts')

const FOLDER = '/safanaturals/site'

async function uploadImages() {
  const imagekit = new ImageKit({
    publicKey: process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY,
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT,
  })
  const urls = new Map((await imagekit.listFiles({ path: FOLDER, limit: 1000 })).map((file) => [file.name, file.url]))
  const dir = path.join(root, 'public/images/safa')
  const missing = fs.readdirSync(dir).filter((name) => !urls.has(name))

  let uploaded = 0
  const worker = async () => {
    for (let name = missing.pop(); name; name = missing.pop()) {
      const result = await imagekit.upload({ file: fs.readFileSync(path.join(dir, name)), fileName: name, folder: FOLDER, useUniqueFileName: false })
      urls.set(name, result.url)
      uploaded++
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  console.log(`Images: ${uploaded} uploaded, ${urls.size} in ${FOLDER}`)
  return urls
}

/** The same content with every built-in image path replaced by its ImageKit address */
function withUrls(value, urls) {
  if (typeof value === 'string') return value.startsWith('/images/safa/') ? (urls.get(value.split('/').pop()) ?? value) : value
  if (Array.isArray(value)) return value.map((item) => withUrls(item, urls))
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withUrls(v, urls)]))
  return value
}

async function seed(db, urls) {
  const insert = async (table, row, conflict) => {
    const keys = Object.keys(row)
    const values = keys.map((key) => (row[key] && typeof row[key] === 'object' ? JSON.stringify(row[key]) : row[key]))
    const { rows } = await db.query(
      `INSERT INTO public.${table} (${keys.join(', ')}) VALUES (${keys.map((_, i) => `$${i + 1}`)})
       ${conflict ? `ON CONFLICT (${conflict}) DO NOTHING` : ''} RETURNING *`,
      values
    )
    return rows[0]
  }
  const isEmpty = async (table) => (await db.query(`SELECT 1 FROM public.${table} LIMIT 1`)).rowCount === 0
  const added = []

  // An empty table means a new shop. Later runs must not bring back something the admin deleted.
  if ((await isEmpty('categories')) && (await isEmpty('products'))) {
    const categoryIds = new Map()
    for (const [i, { name, slug, description, image_url }] of withUrls(FALLBACK_CATEGORIES, urls).entries()) {
      categoryIds.set(slug, (await insert('categories', { name, slug, description, image_url, display_order: i })).id)
    }
    for (const product of withUrls(Object.values(FALLBACK_PRODUCTS), urls)) {
      const { id: product_id } = await insert('products', {
        category_id: categoryIds.get(product.categories.slug),
        name: product.name,
        slug: product.slug,
        short_description: product.short_description,
        description: product.description,
        featured_image_url: product.featured_image_url,
        is_active: product.is_active,
        is_featured: product.is_featured,
        use_global_faqs: product.use_global_faqs,
      })
      const children = [
        ['product_variants', product.product_variants],
        ['product_images', product.product_images],
        ['product_information', product.product_information],
        ['product_faqs', product.product_faqs],
      ]
      for (const [table, rows] of children) for (const { id: _builtInId, ...row } of rows) await insert(table, { product_id, ...row })
    }
    // Parcel sizes, used later by the courier
    for (const [pack, w, l, b, h] of [['250g', 0.28, 18, 12, 4], ['500g', 0.55, 22, 15, 5], ['1kg', 1.08, 25, 18, 7]]) {
      await db.query('UPDATE public.product_variants SET weight_kg=$2, length_cm=$3, width_cm=$4, height_cm=$5 WHERE variant_name=$1', [pack, w, l, b, h])
    }
    added.push('categories and products')
  }

  for (const [table, rows] of [
    ['recipes', RECIPES],
    ['blog_posts', BLOG_POSTS],
    ['hero_slides', START_HERO_SLIDES],
    ['global_faqs', START_FAQS],
    ['announcements', [START_ANNOUNCEMENT]],
  ]) {
    if (!(await isEmpty(table))) continue
    for (const { id: _builtInId, ...row } of withUrls(rows, urls)) await insert(table, row)
    added.push(table)
  }

  for (const [key, data] of Object.entries({ home: HOME_DEFAULTS, ...SITE_DEFAULTS })) {
    if (await insert('site_content', { key, data: withUrls(data, urls) }, 'key')) added.push(`page content: ${key}`)
  }
  console.log(added.length ? `Added: ${added.join(', ')}` : 'Content: nothing new to add')
}

async function main() {
  const db = new Client({
    connectionString: process.env.DATABASE_URL,
    // Supabase signs its database certificate with its own authority, which Node does not know
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  })
  const [urls] = await Promise.all([uploadImages(), db.connect()])
  try {
    await db.query('BEGIN')
    await db.query(fs.readFileSync(path.join(root, 'supabase/complete_schema.sql'), 'utf8'))
    await seed(db, urls)
    await db.query('COMMIT')
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally {
    await db.end()
  }
}

main().catch((error) => {
  console.error('Setup failed, nothing was changed in the database:', error.message)
  process.exit(1)
})
