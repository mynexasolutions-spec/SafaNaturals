'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'
import { returnStock, takeStock, type StockLine } from '@/lib/stock'
import { CANCELLED_SHIPMENT, cancelShipment, hasLiveShipment } from '@/lib/shiprocket'

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']
const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded']

const isCodMethod = (method?: string | null) => /cash on delivery/i.test(method || '')

/** Stock is taken when a COD order is placed, or when an online order is paid. */
const tookStock = (order: { payment_method: string | null; payment_status: string }) =>
  isCodMethod(order.payment_method) || order.payment_status === 'paid' || order.payment_status === 'refunded'

function revalidateOrderConsumers(orderId: string) {
  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${orderId}`)
  revalidatePath('/account/orders')
  revalidatePath('/account')
  revalidatePath('/', 'layout')
}

function isMissingColumnError(error: { code?: string; message?: string } | null) {
  if (!error) return false
  return (
    error.code === 'PGRST204' ||
    /column .* does not exist/i.test(error.message || '')
  )
}

export async function updateOrderStatus(
  orderId: string,
  status: string
): Promise<{ success: boolean; error?: string; warning?: string }> {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: UNAUTHORIZED_ERROR }
  }

  if (!ORDER_STATUSES.includes(status)) {
    return { success: false, error: 'Invalid order status.' }
  }

  const adminClient = createAdminClient()
  const now = new Date().toISOString()

  const { data: current } = await adminClient
    .from('orders')
    .select('*, order_items (variant_id, quantity)')
    .eq('id', orderId)
    .maybeSingle()

  if (!current) {
    return { success: false, error: 'Order not found.' }
  }

  // Cancelling an order that already has a courier booking: cancel it with Shiprocket FIRST.
  // If that is refused (e.g. the parcel is already in transit) the order stays as it is, so we
  // never end up with a cancelled order whose parcel is still on its way to the customer.
  let shipmentCancelled = false
  if (status === 'cancelled' && current.order_status !== 'cancelled') {
    const cancelResult = await cancelShipment(current)
    if (!cancelResult.ok) {
      return {
        success: false,
        error: `The shipment was not cancelled: ${cancelResult.error}. The order was NOT cancelled.`
      }
    }
    shipmentCancelled = cancelResult.cancelled
  }

  const updateData: any = {
    order_status: status,
    updated_at: now,
  }

  if (status === 'shipped') {
    updateData.shipped_at = current?.shipped_at || now
    updateData.delivered_at = null
    updateData.cancelled_at = null
  } else if (status === 'delivered') {
    updateData.shipped_at = current?.shipped_at || now
    updateData.delivered_at = current?.delivered_at || now
    updateData.cancelled_at = null
  } else if (status === 'cancelled') {
    updateData.cancelled_at = now
    if (shipmentCancelled) Object.assign(updateData, CANCELLED_SHIPMENT)
  } else {
    updateData.shipped_at = null
    updateData.delivered_at = null
    updateData.cancelled_at = null
  }

  // A cancelled order gives its packs back, and takes them again when it is reopened
  const lines: StockLine[] = current.order_items || []
  const holdsStock = tookStock(current)
  const cancelling = status === 'cancelled' && current.order_status !== 'cancelled'
  const reopening = status !== 'cancelled' && current.order_status === 'cancelled'

  if (reopening && holdsStock && !(await takeStock(adminClient, lines))) {
    return { success: false, error: 'There is not enough stock to reopen this order. Add stock first.' }
  }

  // Only if both statuses are still the ones we read, so two clicks (or a payment coming in) can never move the stock twice
  const save = (data: Record<string, unknown>) =>
    adminClient
      .from('orders')
      .update(data)
      .eq('id', orderId)
      .eq('order_status', current.order_status)
      .eq('payment_status', current.payment_status)
      .select('id')

  let { data: saved, error } = await save(updateData)
  if (isMissingColumnError(error)) ({ data: saved, error } = await save({ order_status: status, updated_at: now }))

  if ((error || !saved?.length) && reopening && holdsStock) await returnStock(adminClient, lines)

  if (error) {
    console.error('Failed to update order status:', error)
    return { success: false, error: error.message }
  }

  if (!saved?.length) return { success: false, error: 'This order was just changed somewhere else. Please refresh the page.' }

  const failed = cancelling && holdsStock ? (await returnStock(adminClient, lines)).failed : 0

  revalidateOrderConsumers(orderId)
  return {
    success: true,
    ...(failed ? { warning: `The status was saved, but ${failed} pack(s) could not be added back to stock. Please adjust the stock by hand.` } : {}),
  }
}

export async function updatePaymentStatus(
  orderId: string,
  status: string
): Promise<{ success: boolean; error?: string; warning?: string }> {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: UNAUTHORIZED_ERROR }
  }

  if (!PAYMENT_STATUSES.includes(status)) {
    return { success: false, error: 'Invalid payment status.' }
  }

  const adminClient = createAdminClient()
  const now = new Date().toISOString()

  const { data: current } = await adminClient
    .from('orders')
    .select('*, order_items (variant_id, quantity)')
    .eq('id', orderId)
    .maybeSingle()

  if (!current) {
    return { success: false, error: 'Order not found.' }
  }

  const updateData: any = {
    payment_status: status,
    updated_at: now,
  }

  if (status === 'paid') {
    updateData.paid_at = current?.paid_at || now
  } else if (status !== 'paid') {
    updateData.paid_at = null
  }

  // An online order holds stock only once it is paid, so marking it paid (or unpaid) by hand moves the stock too.
  // A cancelled order holds none.
  const lines: StockLine[] = current.order_items || []
  const active = current.order_status !== 'cancelled'
  const heldStock = active && tookStock(current)
  const holdsStock = active && tookStock({ ...current, payment_status: status })
  const taking = holdsStock && !heldStock

  if (taking && !(await takeStock(adminClient, lines))) {
    return { success: false, error: 'There is not enough stock for this order. Add stock first, then change the payment status.' }
  }

  // Only if both statuses are still the ones we read: the payment may be confirmed by Razorpay at this very moment
  const save = (data: Record<string, unknown>) =>
    adminClient
      .from('orders')
      .update(data)
      .eq('id', orderId)
      .eq('order_status', current.order_status)
      .eq('payment_status', current.payment_status)
      .select('id')

  let { data: saved, error } = await save(updateData)
  if (isMissingColumnError(error)) ({ data: saved, error } = await save({ payment_status: status, updated_at: now }))

  if ((error || !saved?.length) && taking) await returnStock(adminClient, lines)

  if (error) {
    console.error('Failed to update payment status:', error)
    return { success: false, error: error.message }
  }

  if (!saved?.length) return { success: false, error: 'This order was just changed somewhere else. Please refresh the page.' }

  const failed = heldStock && !holdsStock ? (await returnStock(adminClient, lines)).failed : 0

  revalidateOrderConsumers(orderId)
  return {
    success: true,
    ...(failed ? { warning: `The status was saved, but ${failed} pack(s) could not be added back to stock. Please adjust the stock by hand.` } : {}),
  }
}

// ─────────────────────────── Delete an order ───────────────────────────

type DeletableOrder = {
  id: string
  order_number: string
  order_status: string
  payment_status: string
  payment_method: string | null
  total_amount: number | string
  awb_number: string | null
  shipment_id: string | null
  shipment_status: string | null
  shipping_address: { full_name?: string } | null
  order_items: { product_name: string; variant_name: string; quantity: number; variant_id: string | null }[] | null
}

async function loadDeletableOrder(admin: ReturnType<typeof createAdminClient>, orderId: string) {
  const { data } = await admin
    .from('orders')
    .select('*, order_items (product_name, variant_name, quantity, variant_id)')
    .eq('id', orderId)
    .maybeSingle()
  return (data as DeletableOrder | null) ?? null
}

function describeDeletion(order: DeletableOrder) {
  // Cancelling already gave the packs back
  const stockDeducted = order.order_status !== 'cancelled' && tookStock(order)

  const hasActiveShipment = hasLiveShipment(order) && order.order_status !== 'cancelled'

  const items = order.order_items || []
  return {
    orderNumber: order.order_number,
    customerName: order.shipping_address?.full_name || 'Customer',
    total: Number(order.total_amount) || 0,
    orderStatus: order.order_status,
    paymentStatus: order.payment_status,
    paymentMethod: order.payment_method || '',
    paidOnline: order.payment_status === 'paid' && !isCodMethod(order.payment_method),
    itemCount: items.length,
    units: items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    stockDeducted,
    blockedReason: hasActiveShipment
      ? `This order has an active courier shipment${order.awb_number ? ` (AWB ${order.awb_number})` : ' on Shiprocket'}. Cancel the order first (that cancels the shipment), then delete it.`
      : null,
  }
}

export type OrderDeleteInfo = ReturnType<typeof describeDeletion>

/** Facts shown in the "Delete order?" confirmation. */
export async function getOrderDeleteInfo(
  orderId: string
): Promise<{ success: true; info: OrderDeleteInfo } | { success: false; error: string }> {
  if (!(await isAdminAuthenticated())) return { success: false, error: UNAUTHORIZED_ERROR }

  const order = await loadDeletableOrder(createAdminClient(), orderId)
  if (!order) return { success: false, error: 'Order not found.' }
  return { success: true, info: describeDeletion(order) }
}

/** Permanently deletes an order and its items. Optionally puts the sold packs back into stock. */
export async function deleteOrder(
  orderId: string,
  restoreStock: boolean
): Promise<{ success: boolean; error?: string; warning?: string; restoredUnits?: number }> {
  if (!(await isAdminAuthenticated())) return { success: false, error: UNAUTHORIZED_ERROR }

  const admin = createAdminClient()
  const order = await loadDeletableOrder(admin, orderId)
  if (!order) return { success: false, error: 'Order not found.' }

  const info = describeDeletion(order)
  if (info.blockedReason) return { success: false, error: info.blockedReason }

  // Only if both statuses are still the ones we read: cancelling in another tab may have returned the stock
  // already, or the customer may just have paid
  const { data: deleted, error } = await admin
    .from('orders')
    .delete()
    .eq('id', orderId)
    .eq('order_status', order.order_status)
    .eq('payment_status', order.payment_status)
    .select('id')
  if (error) {
    console.error('Failed to delete order:', error)
    return { success: false, error: error.message }
  }

  if (!deleted.length) return { success: false, error: 'This order was just changed somewhere else. Please refresh the page.' }

  const { returned: restoredUnits, failed: failedUnits } =
    restoreStock && info.stockDeducted ? await returnStock(admin, order.order_items || []) : { returned: 0, failed: 0 }

  revalidateOrderConsumers(orderId)
  revalidatePath('/admin')
  revalidatePath('/admin/products')
  revalidatePath('/shop')

  return {
    success: true,
    restoredUnits,
    ...(failedUnits > 0
      ? { warning: `The order was deleted, but ${failedUnits} pack(s) could not be added back to stock. Please adjust that product's stock by hand.` }
      : {}),
  }
}
