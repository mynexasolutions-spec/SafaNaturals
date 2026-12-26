'use client'

import { useState, useTransition } from 'react'
import { Tag, X } from 'lucide-react'
import { applyCoupon, removeCoupon } from '@/actions/coupons'
import type { BuyNow } from '@/lib/buyNow'
import { useT } from '@/contexts/SiteContext'
import { computeDiscount, describeCouponFull, type CouponRules } from '@/lib/coupons'

/** The coupon on this cart. Shared by the cart and checkout summaries, so both always work the same way. */
export function useCoupon(appliedCoupon: CouponRules | null, buyNow: BuyNow | null = null) {
  const [coupon, setCoupon] = useState(appliedCoupon)
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)
  const [pending, startTransition] = useTransition()

  // Follow the server when it changes the coupon itself, e.g. an expired one is removed while ordering
  const serverCode = appliedCoupon?.code ?? null
  const [lastServerCode, setLastServerCode] = useState(serverCode)
  if (serverCode !== lastServerCode) {
    setLastServerCode(serverCode)
    setCoupon(appliedCoupon)
  }

  const apply = (rawCode: string) => {
    if (!rawCode.trim()) return
    startTransition(async () => {
      try {
        const res = await applyCoupon(rawCode, buyNow)
        if (res.success) {
          setCoupon(res.coupon)
          setMessage({ text: `Coupon ${res.coupon.code} applied! You save ₹${res.discount}.`, isError: false })
        } else {
          setMessage({ text: res.error, isError: true })
        }
      } catch {
        setMessage({ text: 'Could not check the coupon. Please try again.', isError: true })
      }
    })
  }

  const remove = () => {
    startTransition(async () => {
      try {
        await removeCoupon()
        setCoupon(null)
        setMessage(null)
      } catch {
        setMessage({ text: 'Could not remove the coupon. Please try again.', isError: true })
      }
    })
  }

  return { coupon, message, pending, apply, remove }
}

export function CouponBox({
  state,
  offers,
  subtotal,
  disabled = false,
}: {
  state: ReturnType<typeof useCoupon>
  offers: CouponRules[]
  subtotal: number
  disabled?: boolean
}) {
  const tx = useT()
  const [code, setCode] = useState('')
  const { coupon, message, pending, apply, remove } = state
  const locked = pending || disabled
  const belowMinimum = !!coupon && subtotal < coupon.min_order_amount

  // Public coupons this cart already qualifies for, best saving first
  const eligibleOffers = coupon
    ? []
    : offers
        .filter((offer) => subtotal >= offer.min_order_amount)
        .map((offer) => ({ offer, saving: computeDiscount(offer, subtotal) }))
        .filter((entry) => entry.saving > 0)
        .sort((a, b) => b.saving - a.saving)
        .slice(0, 3)

  return (
    <div className="pt-2 border-t border-line">
      {coupon ? (
        <div
          className={`flex items-center justify-between gap-2 rounded-[5px] border px-3 py-2 ${
            belowMinimum ? 'bg-amber-50 border-amber-200' : 'bg-leaf-soft border-leaf-line'
          }`}
        >
          <div className="min-w-0">
            <p className={`text-xs font-extrabold ${belowMinimum ? 'text-amber-800' : 'text-forest-soft'}`}>
              <Tag className="inline w-3 h-3 mr-1 -mt-0.5" />
              {coupon.code}
              <span className="ml-1.5 font-semibold">{describeCouponFull(coupon)}</span>
            </p>
            {belowMinimum && (
              <p className="text-xs text-amber-700">
                {tx('Add ₹')}{Math.ceil(coupon.min_order_amount - subtotal)} {tx('more to use this coupon.')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={remove}
            disabled={locked}
            aria-label="Remove coupon"
            className="flex min-w-11 lg:min-w-0 shrink-0 items-center justify-center rounded p-1 text-muted hover:text-rose-600 hover:bg-white/70 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            apply(code)
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={tx('Have a coupon code?')}
              aria-label={tx('Have a coupon code?')}
              autoComplete="off"
              className="w-full rounded-[5px] bg-page border border-line py-2 pl-3 pr-8 text-xs text-forest placeholder:normal-case placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-leaf focus:border-leaf transition-all uppercase"
            />
            <Tag className="w-3.5 h-3.5 text-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <button
            type="submit"
            disabled={locked}
            className="rounded-[5px] bg-tint hover:bg-leaf text-leaf hover:text-white border border-line hover:border-leaf px-3.5 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer shrink-0 disabled:opacity-60"
          >
            {pending ? tx('Checking...') : tx('Apply')}
          </button>
        </form>
      )}

      {eligibleOffers.length > 0 && (
        <div className="mt-2 space-y-1.5">
          <p className="text-xs font-semibold text-muted">{tx('You can use this coupon on your order:')}</p>
          {eligibleOffers.map(({ offer, saving }) => (
            <button
              key={offer.code}
              type="button"
              onClick={() => apply(offer.code)}
              disabled={locked}
              className="w-full flex items-center justify-between gap-2 rounded-[5px] border border-dashed border-leaf/60 bg-surface hover:bg-gold-soft px-3 py-2 text-left transition-colors cursor-pointer disabled:opacity-60"
            >
              <span className="min-w-0">
                <span className="font-mono text-xs font-extrabold tracking-wide text-gold-text">{offer.code}</span>
                <span className="block text-xs text-body">
                  {describeCouponFull(offer)} {tx('· you save ₹')}{saving}
                </span>
              </span>
              <span className="shrink-0 text-xs font-bold text-gold-text">{tx('Tap to apply')}</span>
            </button>
          ))}
        </div>
      )}

      {/* "Applied" only makes sense while the coupon is still on the cart */}
      {message && (message.isError || coupon) && (
        <p role="status" className={`mt-1.5 text-xs font-semibold ${message.isError ? 'text-rose-600' : 'text-emerald-700'}`}>
          {message.text}
        </p>
      )}
    </div>
  )
}
