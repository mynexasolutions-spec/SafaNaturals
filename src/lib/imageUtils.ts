import { ASSETS } from '@/constants/assets'

/**
 * Utility to generate auto-cropped responsive slide URLs for Desktop (16:7) and Mobile (4:5).
 * Works seamlessly with ImageKit, Cloudinary, Unsplash, and local slide assets.
 */

function removeImageKitTransform(url: string): string {
  try {
    const urlObj = new URL(url)
    urlObj.searchParams.delete('tr')
    return urlObj.toString()
  } catch {
    return url.replace(/([?&])tr=[^&]*(&|$)/, '$1').replace(/[?&]$/, '')
  }
}

export function getDesktopSlideUrl(imageUrl?: string): string {
  if (!imageUrl || imageUrl.trim() === '') return ''

  // 1. ImageKit URL transformation (16:7, max width 1920px, smart subject focus)
  if (imageUrl.includes('ik.imagekit.io')) {
    const cleanUrl = removeImageKitTransform(imageUrl)
    const separator = cleanUrl.includes('?') ? '&' : '?'
    return `${cleanUrl}${separator}tr=w-1920,ar-16-7,fo-auto`
  }

  // 2. Cloudinary URL transformation
  if (imageUrl.includes('res.cloudinary.com') && imageUrl.includes('/upload/')) {
    return imageUrl.replace('/upload/', '/upload/c_fill,ar_16:7,g_auto,w_1920/')
  }

  // 3. Unsplash
  if (imageUrl.includes('images.unsplash.com')) {
    const cleanUrl = imageUrl.split('?')[0]
    return `${cleanUrl}?w=1600&h=700&fit=crop&q=80`
  }

  return imageUrl
}

export function getMobileSlideUrl(imageUrl?: string, customMobileUrl?: string): string {
  if (customMobileUrl && customMobileUrl.trim() !== '') {
    return customMobileUrl
  }
  if (!imageUrl || imageUrl.trim() === '') return ''

  // 1. The built-in banner has its own hand-made mobile version
  if (imageUrl === ASSETS.heroDesktop) return ASSETS.heroMobile

  // 2. ImageKit URL transformation (4:5 aspect ratio, max width 800px, smart subject focus)
  if (imageUrl.includes('ik.imagekit.io')) {
    const cleanUrl = removeImageKitTransform(imageUrl)
    const separator = cleanUrl.includes('?') ? '&' : '?'
    return `${cleanUrl}${separator}tr=w-800,ar-4-5,fo-auto`
  }

  // 3. Cloudinary URL transformation (4:5, smart subject focus)
  if (imageUrl.includes('res.cloudinary.com') && imageUrl.includes('/upload/')) {
    return imageUrl.replace('/upload/', '/upload/c_fill,ar_4:5,g_auto,w_800/')
  }

  // 4. Unsplash (4:5 crop)
  if (imageUrl.includes('images.unsplash.com')) {
    const cleanUrl = imageUrl.split('?')[0]
    return `${cleanUrl}?w=800&h=1000&fit=crop&q=80`
  }

  return imageUrl
}
