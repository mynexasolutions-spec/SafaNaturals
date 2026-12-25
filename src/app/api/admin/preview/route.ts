import { NextResponse } from 'next/server'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { createAdminClient } from '@/lib/supabase/admin'

const MAX_DRAFT_LENGTH = 1_000_000
const DAY = 24 * 60 * 60 * 1000

/** Stores what the admin is typing, so the page inside the preview frame can draw it (see lib/preview.ts). */
export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: UNAUTHORIZED_ERROR }, { status: 401 })

  const body = await request.text()
  if (body.length > MAX_DRAFT_LENGTH) return NextResponse.json({ error: 'This page is too long to preview.' }, { status: 413 })

  let id: unknown
  let draft: unknown
  try {
    ;({ id, draft } = JSON.parse(body))
  } catch {
    // Handled below
  }
  if (typeof id !== 'string' || !/^[\w-]{8,64}$/.test(id) || !draft || typeof draft !== 'object') {
    return NextResponse.json({ error: 'Invalid preview.' }, { status: 400 })
  }

  const drafts = createAdminClient().from('preview_drafts')
  const [{ error }] = await Promise.all([
    drafts.upsert({ id, data: draft, updated_at: new Date().toISOString() }),
    drafts.delete().lt('updated_at', new Date(Date.now() - DAY).toISOString()),
  ])
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
