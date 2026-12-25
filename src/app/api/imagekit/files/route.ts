import { NextResponse } from 'next/server'
import { getImageKit } from '@/lib/imagekit'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'

const PAGE_SIZE = 40

// The package leaves this method untyped
type ListFiles = (options: Record<string, string | number>) => Promise<ListedFile[]>
type ListedFile = { type: string; fileId: string; name: string; url: string; width?: number; height?: number }

/** Images stored in ImageKit, newest first, for the media library. */
export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: UNAUTHORIZED_ERROR }, { status: 401 })

  const skip = Math.max(0, Number(new URL(request.url).searchParams.get('skip')) || 0)
  try {
    const kit = getImageKit()
    const files = await (kit.listFiles as ListFiles).call(kit, { fileType: 'image', sort: 'DESC_CREATED', limit: PAGE_SIZE, skip })
    return NextResponse.json({
      files: files.flatMap((file) =>
        file.type === 'file' ? [{ id: file.fileId, name: file.name, url: file.url, width: file.width, height: file.height }] : []
      ),
      more: files.length === PAGE_SIZE,
    })
  } catch (error) {
    console.error('Could not list ImageKit files:', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'The media library could not be loaded. Please try again.' }, { status: 502 })
  }
}
