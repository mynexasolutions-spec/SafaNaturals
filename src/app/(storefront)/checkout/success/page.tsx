import { getSite, getT } from '@/lib/site'
import Link from 'next/link'
import { NO_INDEX } from '@/lib/seo'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { Package, Truck, ShieldCheck, Check, CreditCard, Banknote } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { getEffectiveUser } from '@/lib/userAuth'
import { isAdminAuthenticated } from '@/lib/adminAuth'
import { isValidReceiptToken } from '@/lib/receiptToken'
import { describeRazorpayMethod } from '@/lib/razorpay'
import CopyText from '@/components/storefront/CopyText'

export const metadata = {
  title: 'Order Confirmed',
  robots: NO_INDEX,
}

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const [tx, { brand }] = await Promise.all([getT(), getSite()])
  const resolvedParams = await searchParams
  const orderNumber = typeof resolvedParams.order_number === 'string' ? resolvedParams.order_number.trim() : ''

  // Without a database no order can exist
  if (!orderNumber || !isSupabaseConfigured) redirect('/cart')

  const receiptToken = typeof resolvedParams.t === 'string' ? resolvedParams.t : undefined

  // Payment details are only shown to whoever just paid (signed receipt token), the order's owner, or an admin
  let payment: {
    isCod: boolean
    total: number
    paid: boolean
    paymentId: string | null
    method: string | null
    paidAt: string | null
  } | null = null

  if (orderNumber) {
    const { data: order, error } = await createAdminClient()
      .from('orders')
      .select('total_amount, payment_method, payment_status, razorpay_payment_id, paid_at, user_id, shipping_address')
      .eq('order_number', orderNumber)
      .maybeSingle()

    // Only when the lookup worked: a database error must not hide the page from someone who just paid
    if (!order && !error) redirect('/cart')

    if (order) {
      let allowed = isValidReceiptToken(orderNumber, receiptToken)
      if (!allowed) {
        const [user, isAdmin] = await Promise.all([getEffectiveUser(), isAdminAuthenticated()])
        allowed = isAdmin || (!!user && order.user_id === user.id)
      }

      if (allowed) {
        const isCod = /cash on delivery/i.test(order.payment_method || '')

        // Ask Razorpay how the customer paid (UPI / card / ...); never blocks the page
        const method = !isCod && order.razorpay_payment_id ? await describeRazorpayMethod(order.razorpay_payment_id) : null

        payment = {
          isCod,
          total: Number(order.total_amount),
          paid: order.payment_status === 'paid',
          paymentId: order.razorpay_payment_id || null,
          method,
          paidAt: order.paid_at || null,
        }
      }
    }
  }

  return (
    <div className="bg-page py-16 sm:py-24 min-h-screen flex items-center justify-center relative overflow-x-clip">
      {/* ── Ambient Background Lighting Gradients ── */}
      <div
        className="absolute inset-0 pointer-events-none select-none z-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 10%, rgba(243,188,36, 0.08) 0%, transparent 45%),
            radial-gradient(circle at 92% 15%, rgba(243,188,36, 0.06) 0%, transparent 35%),
            radial-gradient(circle at 8% 85%, rgba(11,61,11, 0.06) 0%, transparent 40%)
          `,
        }}
      />

      <div className="max-w-xl w-full mx-auto px-4 sm:px-6 relative z-10">
        <div className="bg-white rounded-[5px] border border-line p-7 sm:p-10 text-center shadow-[0_4px_24px_rgba(11,61,11,0.05)]">
          
          {/* Brand Logo & Success Badge */}
          <div className="relative mx-auto w-20 h-20 mb-6 flex items-center justify-center">
            <div className="w-20 h-20 rounded-[5px] overflow-hidden border border-line bg-page shadow-xs flex items-center justify-center">
              <Image
                src={brand.iconImage}
                alt={brand.siteName}
                width={64}
                height={64}
                className="object-contain p-1"
              />
            </div>
            <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-[5px] bg-forest-soft text-white flex items-center justify-center shadow-md ring-2 ring-white">
              <Check className="w-4 h-4 text-white" />
            </div>
          </div>

          {/* Success Pill Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-leaf-soft border border-leaf-line text-forest-soft text-xs font-bold uppercase tracking-wider mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-forest-soft" />
            <span>{tx('ORDER PLACED SUCCESSFULLY')}</span>
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-forest mb-2">
            {tx('Thank You for Your Order!')}
          </h1>
          
          <p className="text-base text-muted mb-6 leading-relaxed max-w-md mx-auto">
            {tx('Your order has been received and is being prepared with utmost hygiene and care.')}
          </p>

          {orderNumber && (
            <div className="bg-page border border-line rounded-[5px] p-4 mb-6 flex flex-col items-center justify-center">
              <span className="text-xs font-bold text-muted uppercase tracking-widest mb-1">
                {tx('Order Reference Number')}
              </span>
              <span className="text-xl sm:text-2xl font-mono font-extrabold text-forest tracking-wider">
                {orderNumber}
              </span>
            </div>
          )}

          {/* Payment details */}
          {payment && (
            <div className="bg-white border border-line rounded-[5px] p-4 mb-6 text-left">
              <div className="flex items-center gap-2 mb-3">
                {payment.isCod ? (
                  <Banknote className="w-4 h-4 text-gold-rich" />
                ) : (
                  <CreditCard className="w-4 h-4 text-gold-rich" />
                )}
                <span className="text-xs font-bold text-muted uppercase tracking-widest">{tx('Payment details')}</span>
              </div>

              <dl className="space-y-2.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">{tx('Status')}</dt>
                  <dd>
                    {payment.isCod ? (
                      <span className="inline-flex px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                        {tx('Pay on delivery')}
                      </span>
                    ) : payment.paid ? (
                      <span className="inline-flex px-2 py-0.5 rounded-full bg-leaf-soft border border-leaf-line text-forest-soft text-xs font-bold">
                        {tx('Paid')}
                      </span>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                        {tx('Confirming payment')}
                      </span>
                    )}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">{payment.isCod ? tx('Amount to pay') : tx('Amount')}</dt>
                  <dd className="font-extrabold text-gold-text">₹{payment.total.toLocaleString('en-IN')}</dd>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">{tx('Method')}</dt>
                  <dd className="font-semibold text-forest text-right">
                    {payment.isCod ? tx('Cash on Delivery') : payment.method ? `${payment.method} (Razorpay)` : tx('Online (Razorpay)')}
                  </dd>
                </div>

                {payment.paidAt && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">{tx('Paid on')}</dt>
                    <dd className="font-semibold text-forest text-right">
                      {new Date(payment.paidAt).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </dd>
                  </div>
                )}

                {payment.paymentId && (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted shrink-0">{tx('Payment ID')}</dt>
                    <dd className="text-right min-w-0">
                      <CopyText value={payment.paymentId} />
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {/* Delivery Note */}
          <div className="p-3.5 bg-leaf-soft border border-leaf-line rounded-[5px] mb-8 flex items-center gap-3 text-left">
            <Truck className="w-5 h-5 text-forest-soft shrink-0" />
            <p className="text-base text-forest-soft leading-relaxed">
              <strong>{tx('Doorstep Delivery:')}</strong> {tx('Your freshly packed seeds will be dispatched soon. Expected delivery is within 2 to 5 business days.')}
            </p>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link 
              href="/shop"
              className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-leaf hover:bg-forest text-white font-bold text-xs sm:text-sm rounded-[5px] shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
            >
              <span>{tx('Continue Shopping')}</span>
            </Link>

            <Link 
              href="/account/orders"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-forest font-bold text-xs sm:text-sm rounded-[5px] border border-line hover:border-forest/40 hover:bg-page transition-all"
            >
              <Package className="w-4 h-4 text-forest" />
              <span>{tx('View My Orders')}</span>
            </Link>
          </div>

        </div>
      </div>
    </div>
  )
}
