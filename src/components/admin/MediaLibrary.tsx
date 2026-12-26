'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, Images, Loader2, Trash2, Upload, X } from 'lucide-react'
import { ImageKitUpload } from '@/components/admin/ImageKitUpload'

type MediaFile = { id: string; name: string; url: string; width?: number; height?: number; used: boolean }

const PAGE_SIZE = 40

const smallButton =
  'inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-60'

/** The images on the website and, apart from them, uploads that nothing uses. With `onPick` a click chooses the image, without it the address can be copied. */
export function MediaLibrary({ onPick }: { onPick?: (url: string) => void }) {
  const [files, setFiles] = useState<MediaFile[]>([])
  const [tab, setTab] = useState<'used' | 'unused'>('used')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const [deleting, setDeleting] = useState('')

  useEffect(() => {
    let active = true
    fetch('/api/imagekit/files')
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error)
        // Keep an image that was uploaded while the list was loading
        if (active) setFiles((current) => [...current.filter((file) => !data.files.some((f: MediaFile) => f.id === file.id)), ...data.files])
      })
      .catch((err) => active && setError((err instanceof Error && err.message) || 'The media library could not be loaded.'))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const showTab = (next: 'used' | 'unused') => {
    setTab(next)
    setVisible(PAGE_SIZE)
  }

  const remove = async (file: MediaFile) => {
    if (!window.confirm(`Delete "${file.name}" for good? If you just added it to a form that is not saved yet, save that form first.`)) return
    setDeleting(file.id)
    setError('')
    try {
      const response = await fetch(`/api/imagekit/files?id=${encodeURIComponent(file.id)}`, { method: 'DELETE' })
      const data = await response.json()
      if (response.ok) setFiles((current) => current.filter((f) => f.id !== file.id))
      else {
        // It was put on the website in the meantime
        if (data.used) setFiles((current) => current.map((f) => (f.id === file.id ? { ...f, used: true } : f)))
        setError(data.error)
      }
    } catch {
      setError('The image could not be deleted. Please try again.')
    } finally {
      setDeleting('')
    }
  }

  const copy = async (file: MediaFile) => {
    await navigator.clipboard.writeText(file.url)
    setCopied(file.id)
    setTimeout(() => setCopied((id) => (id === file.id ? '' : id)), 2000)
  }

  const inTab = files.filter((file) => file.used === (tab === 'used'))

  return (
    <div className="space-y-4">
      <ImageKitUpload
        folder="/uploads"
        multiple
        maxFiles={20}
        onSuccess={(res) => {
          setFiles((current) => [{ id: res.fileId, name: res.name, url: res.url, used: false }, ...current])
          showTab('unused')
        }}
      >
        {({ open, isUploading }) => (
          <button type="button" onClick={open} disabled={isUploading} className={smallButton}>
            {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {isUploading ? 'Uploading…' : 'Upload images'}
          </button>
        )}
      </ImageKitUpload>

      <div className="flex flex-wrap gap-2">
        {([['used', 'On the website'], ['unused', 'Not used']] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => showTab(key)}
            className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors ${
              tab === key ? 'border-forest bg-forest text-white' : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
            }`}
          >
            {label}
            {!loading && ` (${files.filter((file) => file.used === (key === 'used')).length})`}
          </button>
        ))}
      </div>
      {tab === 'unused' && (
        <p className="text-sm text-stone-600">
          These images were uploaded but are not on the website. They move to the other list once you use one and save.
        </p>
      )}

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
        {inTab.slice(0, visible).map((file) => {
          const picture = (
            <>
              {/* A small copy made by ImageKit, so the list stays light */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${file.url}?tr=w-320,h-240,cm-pad_resize`} alt={file.name} loading="lazy" className="aspect-[4/3] w-full bg-stone-100 object-contain" />
              <span className="block truncate px-3 pt-2 text-xs font-semibold text-stone-700">{file.name}</span>
              <span className="block px-3 pb-2 text-xs text-stone-500">{file.width ? `${file.width} × ${file.height}` : 'New'}</span>
            </>
          )
          return (
            <li key={file.id} className="overflow-hidden rounded-xl border border-stone-200 bg-white">
              {onPick ? (
                <button type="button" onClick={() => onPick(file.url)} className="block w-full cursor-pointer text-left hover:bg-gold-soft">
                  {picture}
                </button>
              ) : (
                <>
                  {picture}
                  <button
                    type="button"
                    onClick={() => copy(file)}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 border-t border-stone-100 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                  >
                    {copied === file.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied === file.id ? 'Copied' : 'Copy link'}
                  </button>
                  {!file.used && (
                    <button
                      type="button"
                      onClick={() => remove(file)}
                      disabled={!!deleting}
                      className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 border-t border-stone-100 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      {deleting === file.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      {deleting === file.id ? 'Deleting…' : 'Delete'}
                    </button>
                  )}
                </>
              )}
            </li>
          )
        })}
      </ul>

      {loading && <Loader2 className="mx-auto h-6 w-6 animate-spin text-stone-400" aria-label="Loading" />}
      {!loading && !error && inTab.length === 0 && (
        <p className="py-10 text-center text-sm text-stone-500">{tab === 'used' ? 'No images on the website yet.' : 'Every uploaded image is on the website.'}</p>
      )}
      {inTab.length > visible && (
        <button
          type="button"
          onClick={() => setVisible((count) => count + PAGE_SIZE)}
          className={`${smallButton} mx-auto flex min-h-11 px-6`}
        >
          Show more
        </button>
      )}
    </div>
  )
}

/** Opens the media library in a window and returns the chosen image. */
export function MediaPickerButton({ onPick }: { onPick: (url: string) => void }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={smallButton}>
        <Images className="h-3.5 w-3.5" />
        Choose from library
      </button>
      {open && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Media library"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-stone-900/50 p-4"
          onClick={(event) => event.target === event.currentTarget && setOpen(false)}
        >
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-2xl bg-page shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3">
              <p className="font-bold text-stone-900">Choose an image</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <MediaLibrary
                onPick={(url) => {
                  onPick(url)
                  setOpen(false)
                }}
              />
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
