import { Star } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { HOME_DEFAULTS, type HomeContent } from '@/lib/homeContent'
import { SnapCarousel } from './SnapCarousel'
import { GoldRule } from './SectionBits'

type Review = { id: string; name: string; rating: number; text: string }

/** Latest approved reviews that have text. Only real customer reviews are ever shown here. */
async function getApprovedReviews(): Promise<Review[]> {
  try {
    const admin = createAdminClient()
    const { data } = await admin
      .from('reviews')
      .select('id, rating, review_text, user_id')
      .eq('is_approved', true)
      .not('review_text', 'is', null)
      .gte('rating', 1)
      .order('created_at', { ascending: false })
      .limit(9)
    const rows = (data ?? []).filter((r) => r.review_text?.trim())
    if (rows.length === 0) return []

    const ids = [...new Set(rows.map((r) => r.user_id).filter(Boolean))]
    const [profiles, users] = await Promise.all([
      admin.from('profiles').select('id, full_name').in('id', ids),
      admin.from('users').select('id, full_name').in('id', ids),
    ])
    const names = new Map([...(users.data ?? []), ...(profiles.data ?? [])].filter((p) => p.full_name).map((p) => [p.id, p.full_name as string]))
    return rows.map((r) => ({ id: r.id, name: names.get(r.user_id) || 'Verified Customer', rating: Number(r.rating), text: r.review_text.trim() }))
  } catch {
    return []
  }
}

export async function CustomerReviews({ content = HOME_DEFAULTS.reviews }: { content?: HomeContent['reviews'] }) {
  const reviews = await getApprovedReviews()
  if (reviews.length === 0) return null

  return (
    <section id="reviews" className="scroll-mt-[calc(var(--header-height)+1rem)] pb-10 lg:pb-14">
      <div className="container-box">
        <div data-reveal="up" className="mb-6 flex items-center justify-center gap-4">
          <GoldRule />
          <h2 className="text-center font-serif text-3xl font-bold leading-tight text-[#1E120D] sm:text-5xl">
            {content.titleFirst} <span className="text-[#4A6B16]">{content.titleHighlight}</span>
          </h2>
          <GoldRule flip />
        </div>
        <SnapCarousel label="Customer reviews" itemClassName="w-[88%] sm:w-[46%] lg:w-[calc((100%-3rem)/3)]">
          {reviews.map((review) => (
            <figure key={review.id} className="h-full rounded-2xl bg-white p-5 shadow-[0_8px_26px_rgba(30,18,13,0.08)]">
              <figcaption className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F8E3CC] font-serif text-xl font-bold text-[#3A2015]">{review.name.charAt(0).toUpperCase()}</span>
                <span>
                  <span className="block font-bold text-[#1E120D]">{review.name}</span>
                  <span className="flex" role="img" aria-label={`${review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className={`h-4 w-4 ${n <= review.rating ? 'fill-[#F5A623] text-[#F5A623]' : 'text-[#D9C8B8]'}`} />
                    ))}
                  </span>
                </span>
              </figcaption>
              <blockquote className="mt-3 line-clamp-5 leading-relaxed text-[#4A352B]">“{review.text}”</blockquote>
            </figure>
          ))}
        </SnapCarousel>
      </div>
    </section>
  )
}
