// Server-only. Shiprocket integration: booking (order, AWB, pickup), label, cancelling, tracking
// and keeping the order status in step with the courier.
//
// Columns on `orders`: shipment_id is Shiprocket's shipment id, awb_number the courier's AWB, and
// shipment_response holds the rest of the booking (see ShipmentData).

import { isAddressTooShort } from '@/lib/addressRules'
import { createAdminClient } from '@/lib/supabase/admin'

const BASE_URL = 'https://apiv2.shiprocket.in/v1/external'
const NOT_CONFIGURED =
  'Shiprocket is not configured on the server (SHIPROCKET_MAIL, SHIPROCKET_SECRET, SHIPROCKET_PICKUP_LOCATION).'

type Json = Record<string, unknown>
type AdminClient = ReturnType<typeof createAdminClient>

function getConfig() {
  const email = process.env.SHIPROCKET_MAIL?.trim()
  const password = process.env.SHIPROCKET_SECRET?.trim()
  const pickupLocation = process.env.SHIPROCKET_PICKUP_LOCATION?.trim()
  return email && password && pickupLocation ? { email, password, pickupLocation } : null
}

export function isShiprocketConfigured() {
  return getConfig() !== null
}

export function isCodPayment(paymentMethod: string | null | undefined) {
  return /cash on delivery|\bcod\b/i.test(paymentMethod || '')
}

const asRecord = (value: unknown): Json =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : {}

/** Text of a string or number; Shiprocket's "nothing here" values become an empty string. */
function text(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') return ''
  const result = String(value).trim()
  return /^(na|n\/a|null|none|0)$/i.test(result) ? '' : result
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : 'Could not reach Shiprocket.')

// ── API client ───────────────────────────────────────────────────────────
class ShiprocketError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

function apiMessage(payload: Json, fallback: string) {
  const details = Object.values(asRecord(payload.errors)).flat().map(text).filter(Boolean)
  return [text(payload.message) || text(payload.error), ...details].filter(Boolean).join(' ') || fallback
}

async function send(path: string, init: RequestInit, timeoutMs: number) {
  const response = await fetch(`${BASE_URL}${path}`, { ...init, cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) })
  const payload = asRecord(await response.json().catch(() => null))
  return { response, payload }
}

// A token is valid for days, so one login per server instance is shared for a few hours
const TOKEN_TTL_MS = 6 * 60 * 60 * 1000
let session: { token: Promise<string>; expiresAt: number } | null = null

async function login(): Promise<string> {
  const config = getConfig()
  if (!config) throw new Error(NOT_CONFIGURED)
  const { response, payload } = await send(
    '/auth/login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: config.email, password: config.password }),
    },
    15000
  )
  const token = text(payload.token)
  if (!response.ok || !token) {
    throw new ShiprocketError(`Shiprocket login failed: ${apiMessage(payload, `HTTP ${response.status}`)}`, response.status)
  }
  return token
}

function getToken() {
  if (session && session.expiresAt > Date.now()) return session.token
  const current = { token: login(), expiresAt: Date.now() + TOKEN_TTL_MS }
  session = current
  current.token.catch(() => {
    if (session === current) session = null
  })
  return current.token
}

async function api(method: 'GET' | 'POST', path: string, body?: Json, timeoutMs = 20000): Promise<Json> {
  for (let attempt = 1; ; attempt++) {
    const token = await getToken()
    const { response, payload } = await send(
      path,
      {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: body ? JSON.stringify(body) : undefined,
      },
      timeoutMs
    )
    // The shared token was revoked or expired early: log in again once
    if (response.status === 401 && attempt === 1) {
      session = null
      continue
    }
    if (!response.ok) {
      throw new ShiprocketError(apiMessage(payload, `Shiprocket returned HTTP ${response.status}`), response.status)
    }
    return payload
  }
}

// ── Booking data ─────────────────────────────────────────────────────────
/** Stored in orders.shipment_response. */
export type ShipmentData = {
  /** Order number we gave Shiprocket. A new booking after a cancelled one gets a suffix. */
  reference?: string
  /** Shiprocket's own order id */
  order_id?: string
  pickup_scheduled?: boolean
  pickup_date?: string | null
  pickup_error?: string | null
  /** Latest status text from the courier */
  courier_status?: string
}

export const shipmentData = (value: unknown): ShipmentData => asRecord(value) as ShipmentData

const isCancelledStatus = (status: string) => /cancell?ed/i.test(status)

type RemoteOrder = { orderId: string; shipmentId: string; awb: string; courier: string; status: string }

function readRemoteOrder(order: Json): RemoteOrder {
  // One shipment comes as an object or as a list with one entry, depending on the endpoint
  const shipment = asRecord(Array.isArray(order.shipments) ? order.shipments[0] : order.shipments)
  return {
    orderId: text(order.id),
    shipmentId: text(shipment.id) || text(shipment.shipment_id),
    awb: text(shipment.awb) || text(shipment.awb_code) || text(order.awb_code),
    courier: text(shipment.courier) || text(shipment.courier_name) || text(order.courier_name),
    status: text(order.status),
  }
}

async function getRemoteOrder(orderId: string): Promise<RemoteOrder> {
  const result = await api('GET', `/orders/show/${encodeURIComponent(orderId)}`)
  return { ...readRemoteOrder(asRecord(result.data)), orderId }
}

/** Finds a live booking by our own reference, for when Shiprocket's reply to the booking never reached us. */
async function findRemoteOrder(reference: string): Promise<RemoteOrder | null> {
  const result = await api('GET', `/orders?per_page=20&search=${encodeURIComponent(reference)}`)
  const list = Array.isArray(result.data) ? result.data.map(asRecord) : []
  const match = list.find((order) => text(order.channel_order_id) === reference && !isCancelledStatus(text(order.status)))
  return match ? readRemoteOrder(match) : null
}

// ── Create shipment ──────────────────────────────────────────────────────
export type ParcelInput = { length: number; width: number; height: number; weight: number }

export type CreateShipmentOutcome =
  | { status: 'created'; waybill: string; pickupError: string | null }
  | { status: 'already_created' | 'already_processing' | 'not_configured' }
  | { status: 'failed'; error: string }

// A booking stuck in "processing" this long means the server died mid-request
const STUCK_PROCESSING_MS = 5 * 60 * 1000

/** "2026-12-25 14:30" in Indian time, whatever the server's own time zone is */
function orderDate(value: string) {
  return new Date(value).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).slice(0, 16)
}

async function assignAwb(shipmentId: string): Promise<{ awb: string; courier: string }> {
  // No courier is forced: Shiprocket picks one using the courier priority set in its dashboard
  const result = await api('POST', '/courier/assign/awb', { shipment_id: Number(shipmentId) }, 30000)
  const data = asRecord(asRecord(result.response).data)
  const awb = text(data.awb_code)
  if (!awb) {
    throw new Error(text(data.awb_assign_error) || apiMessage(result, 'Shiprocket could not assign a courier to this order.'))
  }
  return { awb, courier: text(data.courier_name) }
}

async function requestPickup(shipmentId: string): Promise<Pick<ShipmentData, 'pickup_scheduled' | 'pickup_date' | 'pickup_error'>> {
  try {
    const result = await api('POST', '/courier/generate/pickup', { shipment_id: [Number(shipmentId)] })
    const details = asRecord(result.response)
    if (Number(result.pickup_status) !== 1) {
      return { pickup_scheduled: false, pickup_error: apiMessage(result, text(result.response) || 'Pickup was not scheduled.') }
    }
    return { pickup_scheduled: true, pickup_date: text(details.pickup_scheduled_date) || null, pickup_error: null }
  } catch (error) {
    const message = errorText(error)
    if (/already/i.test(message)) return { pickup_scheduled: true, pickup_error: null }
    return { pickup_scheduled: false, pickup_error: message }
  }
}

/**
 * Books the order: Shiprocket order, then courier (AWB), then pickup. Every finished step is saved, so a
 * retry (e.g. after recharging the wallet) goes on from the step that failed and never books twice.
 */
export async function createShipment(orderId: string, parcel: ParcelInput): Promise<CreateShipmentOutcome> {
  const config = getConfig()
  if (!config) return { status: 'not_configured' }

  const admin = createAdminClient()
  const { data: order, error: orderError } = await admin.from('orders').select('*').eq('id', orderId).maybeSingle()
  if (orderError) throw orderError
  if (!order) return { status: 'failed', error: 'Order not found.' }

  if (order.shipment_status === 'created') return { status: 'already_created' }
  if (order.order_status === 'cancelled') return { status: 'failed', error: 'This order is cancelled.' }
  const isCod = isCodPayment(order.payment_method)
  if (!isCod && order.payment_status !== 'paid') {
    return { status: 'failed', error: 'This online order is not paid yet. Ship it only after the payment is confirmed.' }
  }

  const address = asRecord(order.shipping_address)
  const line1 = text(address.address_line_1)
  const line2 = text(address.address_line_2)
  const phone = text(address.phone).replace(/\D/g, '').slice(-10)
  if (isAddressTooShort(line1, line2)) {
    return { status: 'failed', error: 'The delivery address is too short (at least 10 characters are needed).' }
  }
  if (phone.length !== 10) return { status: 'failed', error: 'The customer phone number must have 10 digits.' }

  // Shiprocket does not take the number of a cancelled order a second time
  const rebooking = order.shipment_status === 'cancelled'
  const saved: ShipmentData = rebooking ? {} : shipmentData(order.shipment_response)
  const triedBefore = Boolean(saved.reference)
  let data: ShipmentData = {
    ...saved,
    reference:
      saved.reference || (rebooking ? `${order.order_number}-R${Date.now().toString(36).slice(-5).toUpperCase()}` : order.order_number),
  }
  let shipmentId = rebooking ? '' : text(order.shipment_id)

  // Claim the order so two admins cannot book it twice. The reference is saved before anything is sent,
  // so a booking whose reply gets lost can still be found.
  const stuckBefore = new Date(Date.now() - STUCK_PROCESSING_MS).toISOString()
  const { data: claimed, error: claimError } = await admin
    .from('orders')
    .update({
      shipment_status: 'processing',
      shipment_error: null,
      shipment_response: data,
      updated_at: new Date().toISOString(),
      ...(rebooking ? { shipment_id: null, awb_number: null, courier_name: null } : {}),
    })
    .eq('id', orderId)
    .neq('order_status', 'cancelled')
    .or(
      `shipment_status.is.null,shipment_status.in.(pending,failed,cancelled),and(shipment_status.eq.processing,updated_at.lt.${stuckBefore})`
    )
    .select('id')
    .maybeSingle()
  if (claimError) throw claimError
  if (!claimed) return { status: 'already_processing' }

  const save = async (patch: Json) => {
    const { error } = await admin.from('orders').update(patch).eq('id', orderId)
    if (error) throw new Error(`Could not save the shipment: ${error.message}`)
  }

  try {
    const { data: items, error: itemsError } = await admin
      .from('order_items')
      .select('product_name, variant_id, variant_name, quantity, price_at_purchase')
      .eq('order_id', orderId)
    if (itemsError) throw new Error(itemsError.message)
    if (!items?.length) throw new Error('Order has no items to ship.')

    const payload = {
      order_id: data.reference,
      order_date: orderDate(order.created_at),
      pickup_location: config.pickupLocation,
      billing_customer_name: text(address.full_name) || 'Customer',
      billing_last_name: '',
      billing_address: line1,
      billing_address_2: line2,
      billing_city: text(address.city),
      billing_pincode: text(address.postal_code),
      billing_state: text(address.state),
      billing_country: 'India',
      billing_email: text(address.email),
      billing_phone: phone,
      shipping_is_billing: true,
      order_items: items.map((item, index) => ({
        name: `${item.product_name} ${item.variant_name || ''}`.trim(),
        sku: String(item.variant_id || `item-${index + 1}`),
        units: Number(item.quantity),
        selling_price: Number(item.price_at_purchase),
      })),
      payment_method: isCod ? 'COD' : 'Prepaid',
      // The courier collects this amount on COD, so it is the final total: delivery fee and coupon included
      sub_total: Number(order.total_amount),
      length: parcel.length,
      breadth: parcel.width,
      height: parcel.height,
      weight: parcel.weight,
    }
    const parcelColumns = {
      shipment_weight_kg: parcel.weight,
      shipment_length_cm: parcel.length,
      shipment_width_cm: parcel.width,
      shipment_height_cm: parcel.height,
    }

    // 1. The order on Shiprocket: the saved one, one whose reply we never saw, or a new one
    let remote: RemoteOrder | null = null
    if (data.order_id) remote = await getRemoteOrder(data.order_id)
    else if (triedBefore) remote = await findRemoteOrder(data.reference as string)

    if (remote && isCancelledStatus(remote.status)) {
      await save(CANCELLED_SHIPMENT)
      return { status: 'failed', error: 'This booking was cancelled on Shiprocket. Create the shipment again to book it anew.' }
    }

    if (!remote) {
      const result = await api('POST', '/orders/create/adhoc', payload, 30000)
      remote = {
        orderId: text(result.order_id),
        shipmentId: text(result.shipment_id),
        awb: text(result.awb_code),
        courier: text(result.courier_name),
        status: text(result.status),
      }
      if (!remote.orderId || !remote.shipmentId) throw new Error(apiMessage(result, 'Shiprocket did not accept the order.'))
    } else if (!remote.awb) {
      const parcelChanged = Object.entries(parcelColumns).some(([column, value]) => Number(order[column]) !== value)
      if (parcelChanged) await api('POST', '/orders/update/adhoc', payload)
    }

    shipmentId = remote.shipmentId || shipmentId
    if (!shipmentId) throw new Error('Shiprocket did not return a shipment id for this order.')
    data = { ...data, order_id: remote.orderId }
    await save({ shipment_id: shipmentId, shipment_response: data, ...parcelColumns })

    // 2. Courier and AWB (needs wallet balance)
    const { awb, courier } = remote.awb ? remote : await assignAwb(shipmentId)
    await save({
      shipment_status: 'created',
      shipment_error: null,
      awb_number: awb,
      courier_name: courier || null,
      shipment_created_at: new Date().toISOString(),
      // Booking a courier means the parcel is being packed
      ...(order.order_status === 'pending' ? { order_status: 'processing' } : {}),
    })

    // 3. Pickup. The shipment is valid without it, so a problem here is only reported.
    data = { ...data, ...(await requestPickup(shipmentId)) }
    const { error: pickupSaveError } = await admin.from('orders').update({ shipment_response: data }).eq('id', orderId)
    if (pickupSaveError) console.error('[Shiprocket] Could not save the pickup details:', pickupSaveError.message)

    return { status: 'created', waybill: awb, pickupError: data.pickup_error ?? null }
  } catch (error) {
    const message = errorText(error)
    await admin
      .from('orders')
      .update({ shipment_status: 'failed', shipment_error: message })
      .eq('id', orderId)
      .eq('shipment_status', 'processing')
    console.error('[Shiprocket] Booking failed', { orderId, message })
    return { status: 'failed', error: message }
  }
}

/** Asks for the pickup again when it could not be scheduled during booking. */
export async function schedulePickup(orderId: string): Promise<{ error: string | null }> {
  const admin = createAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('shipment_id, shipment_status, shipment_response')
    .eq('id', orderId)
    .maybeSingle()
  if (!order?.shipment_id || order.shipment_status !== 'created') return { error: 'Create the shipment first.' }

  const pickup = await requestPickup(order.shipment_id)
  const { error } = await admin
    .from('orders')
    .update({ shipment_response: { ...shipmentData(order.shipment_response), ...pickup } })
    .eq('id', orderId)
  return { error: pickup.pickup_error ?? error?.message ?? null }
}

/** Link to the printable label (PDF). */
export async function getLabelUrl(shipmentId: string): Promise<string> {
  const result = await api('POST', '/courier/generate/label', { shipment_id: [Number(shipmentId)] }, 30000)
  const url = text(result.label_url)
  if (!/^https:\/\//i.test(url)) throw new Error(apiMessage(result, 'Shiprocket did not return a label.'))
  return url
}

// ── Cancel ───────────────────────────────────────────────────────────────
type CancellableOrder = {
  shipment_id?: string | null
  shipment_status?: string | null
  shipment_response?: unknown
  updated_at?: string | null
}

/** True when a Shiprocket booking exists that has not been cancelled, with or without an AWB. */
export const hasLiveShipment = (order: CancellableOrder) => Boolean(order.shipment_id) && order.shipment_status !== 'cancelled'

/** What a cancelled booking leaves on the order: it can be booked again. */
export const CANCELLED_SHIPMENT = {
  shipment_status: 'cancelled',
  shipment_id: null,
  awb_number: null,
  courier_name: null,
  shipment_error: null,
}

export type CancelShipmentOutcome = { ok: true; cancelled: boolean } | { ok: false; error: string }

/** Cancels the order's Shiprocket booking, if there is one. */
export async function cancelShipment(order: CancellableOrder): Promise<CancelShipmentOutcome> {
  const { reference, order_id: savedId } = shipmentData(order.shipment_response)
  if (order.shipment_status === 'cancelled' || (!reference && !order.shipment_id)) return { ok: true, cancelled: false }

  if (order.shipment_status === 'processing' && Date.now() - new Date(order.updated_at || 0).getTime() < STUCK_PROCESSING_MS) {
    return { ok: false, error: 'a booking is in progress, try again in a few minutes' }
  }
  if (!isShiprocketConfigured()) return { ok: false, error: NOT_CONFIGURED }

  try {
    // A failed attempt may still have reached Shiprocket
    const orderId = savedId || (reference ? (await findRemoteOrder(reference))?.orderId : '')
    if (!orderId) return { ok: true, cancelled: false }

    const before = await getRemoteOrder(orderId)
    if (isCancelledStatus(before.status)) return { ok: true, cancelled: true }
    if (orderStatusFrom(before.status)) return { ok: false, error: `the parcel is already on its way (${before.status})` }

    await api('POST', '/orders/cancel', { ids: [Number(orderId)] })

    // Shiprocket can answer "success" and still keep the shipment, so its own status decides
    for (let check = 1; ; check++) {
      const { status } = await getRemoteOrder(orderId)
      if (/cancel/i.test(status)) return { ok: true, cancelled: true }
      if (check === 3) return { ok: false, error: `Shiprocket still shows it as "${status || 'unknown'}", try again in a minute` }
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }
  } catch (error) {
    if (error instanceof ShiprocketError && error.status === 404) return { ok: true, cancelled: true }
    return { ok: false, error: errorText(error) }
  }
}

// ── Tracking ─────────────────────────────────────────────────────────────
export interface ShipmentScan {
  status: string
  location: string
  dateTime: string
  remark?: string
}

export interface ShipmentTracking {
  awb: string
  courier: string | null
  currentStatus: string
  expectedDeliveryDate: string | null
  lastLocation: string | null
  lastUpdate: string | null
  history: ShipmentScan[]
}

async function fetchTracking(awb: string, timeoutMs?: number) {
  const result = await api('GET', `/courier/track/awb/${encodeURIComponent(awb)}`, undefined, timeoutMs)
  const tracking = asRecord(result.tracking_data)
  const summary = asRecord(Array.isArray(tracking.shipment_track) ? tracking.shipment_track[0] : null)
  const activities = Array.isArray(tracking.shipment_track_activities) ? tracking.shipment_track_activities.map(asRecord) : []
  return { tracking, summary, activities, status: text(summary.current_status) }
}

export async function trackShipment(awb: string): Promise<ShipmentTracking> {
  const { tracking, summary, activities, status } = await fetchTracking(awb)
  if (!status && activities.length === 0) {
    throw new Error('No tracking data yet. It can take a little while after the courier picks up the parcel.')
  }

  const history = activities.map((scan) => {
    const activity = text(scan.activity)
    const label = (text(scan['sr-status-label']) || activity || text(scan.status)).replace(/_/g, ' ')
    return {
      status: label,
      location: text(scan.location),
      dateTime: text(scan.date),
      remark: activity && activity !== label ? activity : undefined,
    }
  })

  return {
    awb,
    courier: text(summary.courier_name) || null,
    currentStatus: status || history[0].status,
    expectedDeliveryDate: text(tracking.etd) || text(summary.edd) || null,
    lastLocation: history.find((scan) => scan.location)?.location ?? null,
    lastUpdate: history[0]?.dateTime || null,
    history,
  }
}

// ── Keep orders.order_status in step with the courier ────────────────────
// Orders only move forward (processing, shipped, delivered). "Undelivered", RTO or a cancelled shipment never
// cancel the order: the courier often tries again, so the admin sees the status and decides.
const STATUS_RANK: Record<string, number> = { pending: 0, processing: 1, shipped: 2, delivered: 3 }

function orderStatusFrom(courierStatus: string): 'delivered' | 'shipped' | null {
  const s = courierStatus.toLowerCase().replace(/_/g, ' ')
  // "Pickup scheduled", "Out for pickup", "Pickup exception": the parcel is still with us
  if (/cancel|pickup|not picked/.test(s)) return null
  if (/delivered/.test(s) && !/undeliver|not deliver|partial|rto|return/.test(s)) return 'delivered'
  if (/picked up|transit|reached|out for delivery|shipped|dispatched|rto|return|undeliver|not deliver|partial|delayed|misrouted/.test(s)) {
    return 'shipped'
  }
  return null
}

/** Shiprocket sends Indian time without a zone */
function toIso(value: unknown) {
  const date = new Date(`${text(value).replace(' ', 'T')}+05:30`)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export type SyncableOrder = {
  id: string
  awb_number: string | null
  order_status: string
  shipment_status?: string | null
  shipment_response?: unknown
  shipped_at?: string | null
  delivered_at?: string | null
}

type CourierUpdate = { status: string; awb?: string; courier?: string; pickedUpAt?: string | null; deliveredAt?: string | null }

const isFinished = (order: SyncableOrder) => order.order_status === 'delivered' || order.order_status === 'cancelled'

/** The change a courier update makes to the order, or null when there is nothing new. */
function buildPatch(order: SyncableOrder, update: CourierUpdate): Json | null {
  if (order.order_status === 'cancelled') return null

  const patch: Json = {}
  const data = shipmentData(order.shipment_response)
  // While a booking is running it saves its own data
  const booking = order.shipment_status === 'processing'

  if (update.status && update.status !== data.courier_status && !booking) {
    patch.shipment_response = { ...data, courier_status: update.status }
  }

  if (isCancelledStatus(update.status) && !/rto|return/i.test(update.status)) {
    if (!booking && !isFinished(order)) Object.assign(patch, CANCELLED_SHIPMENT)
  } else {
    // Courier chosen or changed in the Shiprocket dashboard
    if (update.awb && update.awb !== order.awb_number && !booking) {
      Object.assign(patch, { awb_number: update.awb, shipment_status: 'created', shipment_error: null })
      if (update.courier) patch.courier_name = update.courier
      if (order.order_status === 'pending') patch.order_status = 'processing'
    }

    const next = orderStatusFrom(update.status)
    if (next && STATUS_RANK[next] > (STATUS_RANK[order.order_status] ?? 0)) {
      const now = new Date().toISOString()
      patch.order_status = next
      if (!order.shipped_at) patch.shipped_at = update.pickedUpAt || now
      if (next === 'delivered' && !order.delivered_at) patch.delivered_at = update.deliveredAt || now
    }
  }

  return Object.keys(patch).length ? { ...patch, updated_at: new Date().toISOString() } : null
}

/** Saves a courier update, unless the order's status was changed since it was read. */
export async function applyCourierUpdate(admin: AdminClient, order: SyncableOrder, update: CourierUpdate) {
  const patch = buildPatch(order, update)
  if (!patch) return { patch: null, error: null }
  const { data: saved, error } = await admin
    .from('orders')
    .update(patch)
    .eq('id', order.id)
    .eq('order_status', order.order_status)
    .select('id')
  return { patch: saved?.length ? patch : null, error: error?.message ?? null }
}

const MIN_INTERVAL_MS = 60 * 1000
const MAX_PER_SYNC = 15
const PARALLEL = 5
const lastSyncRun = new Map<string, number>()
const lastChecked = new Map<string, number>()

/**
 * Backup for the webhook: pulls the live status of the given orders that are still on their way. Returns the
 * change per order id so the page can show it. Throttled per `scope`; the longest unchecked orders go first.
 */
export async function syncOrderStatuses(orders: SyncableOrder[], scope = 'all'): Promise<Record<string, Json>> {
  const patches: Record<string, Json> = {}
  if (!isShiprocketConfigured()) return patches

  const pending = orders
    .filter((order) => order.awb_number && order.shipment_status === 'created' && !isFinished(order))
    .sort((a, b) => (lastChecked.get(a.id) ?? 0) - (lastChecked.get(b.id) ?? 0))
    .slice(0, MAX_PER_SYNC)
  if (pending.length === 0) return patches

  if (Date.now() - (lastSyncRun.get(scope) ?? 0) < MIN_INTERVAL_MS) return patches
  lastSyncRun.set(scope, Date.now())

  const admin = createAdminClient()
  for (let i = 0; i < pending.length; i += PARALLEL) {
    await Promise.all(
      pending.slice(i, i + PARALLEL).map(async (order) => {
        lastChecked.set(order.id, Date.now())
        try {
          const { summary, status } = await fetchTracking(order.awb_number as string, 5000)
          const { patch } = await applyCourierUpdate(admin, order, {
            status,
            pickedUpAt: toIso(summary.pickup_date),
            deliveredAt: toIso(summary.delivered_date),
          })
          if (patch) patches[order.id] = patch
        } catch {
          // Shiprocket unreachable or no scans yet; the next sync tries again
        }
      })
    )
  }
  return patches
}
