import { requireAdmin } from '@/lib/adminAuth'
import { getHeroSlides, getHeroConfig, getHeroLinkOptions } from '@/actions/admin/hero'
import { LivePreview } from '@/components/admin/LivePreview'
import { HeroConfigDraft } from './_components/HeroConfigDraft'
import { GlobalHeroTextForm } from './_components/GlobalHeroTextForm'
import { HeroSlideList } from './_components/HeroSlideList'
import { TextModeToggle } from './_components/TextModeToggle'
import { ShowTextToggle } from './_components/ShowTextToggle'
import { BannerVisibilityControl } from './_components/BannerVisibilityControl'

export const metadata = {
  title: 'Hero Slides | Admin Dashboard',
}

export const dynamic = 'force-dynamic'

export default async function AdminHeroSlidesPage() {
  await requireAdmin()
  const [slides, heroConfig, linkOptions] = await Promise.all([getHeroSlides(), getHeroConfig(), getHeroLinkOptions()])

  const currentMode = heroConfig.text_mode
  const showText = heroConfig.show_text

  const globalText = {
    ...heroConfig.global_text,
    text_mode: currentMode,
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Hero Section</h1>
          <p className="text-sm text-stone-500 mt-1">
            Manage the sliding background images and text overlay for the storefront homepage.
          </p>
        </div>
        
        {showText && <TextModeToggle currentMode={currentMode} />}
      </div>

      <LivePreview path="/" version={JSON.stringify(slides)}>
      <HeroConfigDraft config={heroConfig} />
      <div className="space-y-6">
        <ShowTextToggle initialShowText={showText} />

        {/* The dark overlay only exists to keep text readable, so this only matters when text is shown */}
        {showText && (
          <BannerVisibilityControl
            initialValue={heroConfig.banner_visibility}
            previewImage={slides.find((s: { is_active?: boolean }) => s.is_active)?.image_url ?? slides[0]?.image_url}
          />
        )}

        {/* One text for all slides (only in this mode) */}
        {showText && currentMode === 'global' && <GlobalHeroTextForm initialData={globalText} />}

        <HeroSlideList initialSlides={slides} showText={showText} linkOptions={linkOptions} />
      </div>
      </LivePreview>
    </div>
  )
}
