import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { applyCourierUpdate, shipmentData } from '@/lib/shiprocket'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Shiprocket posts every shipment status change here (Settings > API > Webhooks) and sends the token
// entered there in the x-api-key header. It refuses webhook addresses containing its own name, hence "courier".

function isValidKey(received: string, secret: string) {
  const a = Buffer.from(received, 'utf8')
  const b = Buffer.from(secret, 'utf8')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

const field = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '')

const COLUMNS = 'id, order_number, awb_number, order_status, shipment_status, shipment_response, shipped_at, delivered_at'

export async function POST(req: NextRequest) {
  try {
    const secret = process.env.SHIPROCKET_WEBHOOK_SECRET?.trim()
    if (!secret) {
      console.error('[Courier Webhook] SHIPROCKET_WEBHOOK_SECRET is not configured.')
      return NextResponse.json({ error: 'Webhook is not configured' }, { status: 500 })
    }
    if (!isValidKey(req.headers.get('x-api-key') || '', secret)) {
      return NextResponse.json({ error: 'Invalid key' }, { status: 401 })
    }

    const payload = await req.json().catch(() => null)
    if (!payload || typeof payload !== 'object') return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })

    const awb = field(payload.awb)
    const status = field(payload.current_status) || field(payload.shipment_status)
    // Our own order number, which Shiprocket sends under either name
    const references = [field(payload.channel_order_id), field(payload.order_id)].filter(Boolean)

    const admin = createAdminClient()
    let order = null

    if (awb) {
      const { data, error } = await admin.from('orders').select(COLUMNS).eq('awb_number', awb).limit(1).maybeSingle()
      if (error) throw new Error(error.message)
      order = data
    }
    for (const reference of order ? [] : references) {
      const { data, error } = await admin
        .from('orders')
        .select(COLUMNS)
        .eq('order_number', reference.replace(/-R[0-9A-Z]{5}$/, ''))
        .limit(1)
        .maybeSingle()
      if (error) throw new Error(error.message)
      // Only for the current booking: a late event of a cancelled one must not touch its replacement
      if (data && data.shipment_status !== 'cancelled' && shipmentData(data.shipment_response).reference === reference) {
        order = data
        break
      }
    }

    // Unknown orders (and the dashboard's test call) are acknowledged so Shiprocket does not keep retrying
    if (!order) return NextResponse.json({ received: true, note: 'Order not found' })

    const { patch, error } = await applyCourierUpdate(admin, order, { status, awb, courier: field(payload.courier_name) })
    if (error) throw new Error(error)

    if (patch) {
      console.log(`[Courier Webhook] Order #${order.order_number}: ${status}`)
      revalidatePath('/admin/orders')
      revalidatePath(`/admin/orders/${order.id}`)
      revalidatePath('/account/orders')
    }
    return NextResponse.json({ received: true, applied: Boolean(patch) })
  } catch (error) {
    console.error('[Courier Webhook] Failed:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
