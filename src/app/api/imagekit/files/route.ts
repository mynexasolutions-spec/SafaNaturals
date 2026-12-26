import { NextResponse } from 'next/server'
import { getImageKit } from '@/lib/imagekit'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { loadMediaUsage } from '@/lib/mediaUsage'

const PAGE_SIZE = 1000

type StoredFile = { type: string; fileId: string; fileType: string; name: string; filePath: string; url: string; width?: number; height?: number }
// The package leaves these methods untyped
type FileMethods = {
  listFiles: (options: Record<string, string | number>) => Promise<StoredFile[]>
  getFileDetails: (fileId: string) => Promise<StoredFile>
  deleteFile: (fileId: string) => Promise<unknown>
}
const storage = () => getImageKit() as unknown as FileMethods

const reason = (error: unknown) => (error instanceof Error ? error.message : error)

/** Every image stored in ImageKit, newest first, and whether the website uses it. */
export async function GET() {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: UNAUTHORIZED_ERROR }, { status: 401 })

  try {
    const listAll = async () => {
      const files: StoredFile[] = []
      for (;;) {
        const page = await storage().listFiles({ fileType: 'image', sort: 'DESC_CREATED', limit: PAGE_SIZE, skip: files.length })
        files.push(...page)
        if (page.length < PAGE_SIZE) return files
      }
    }
    const [files, isUsed] = await Promise.all([listAll(), loadMediaUsage()])
    return NextResponse.json({
      files: files
        .filter((file) => file.type === 'file')
        .map((file) => ({ id: file.fileId, name: file.name, url: file.url, width: file.width, height: file.height, used: isUsed(file.filePath) })),
    })
  } catch (error) {
    console.error('Could not list the media library:', reason(error))
    return NextResponse.json({ error: 'The media library could not be loaded. Please try again.' }, { status: 502 })
  }
}

/** Deletes one image for good, but only when nothing on the website uses it at this moment. */
export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: UNAUTHORIZED_ERROR }, { status: 401 })

  const id = new URL(request.url).searchParams.get('id') ?? ''
  if (!/^[a-z0-9]{8,64}$/i.test(id)) return NextResponse.json({ error: 'This image was not found.' }, { status: 400 })

  try {
    const [file, isUsed] = await Promise.all([storage().getFileDetails(id), loadMediaUsage()])
    if (file.fileType !== 'image') return NextResponse.json({ error: 'Only images can be deleted here.' }, { status: 400 })
    if (isUsed(file.filePath)) {
      return NextResponse.json({ error: 'This image is used on the website, so it was not deleted.', used: true }, { status: 409 })
    }
    await storage().deleteFile(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Could not delete the image:', reason(error))
    return NextResponse.json({ error: 'The image could not be deleted. Please try again.' }, { status: 502 })
  }
}
