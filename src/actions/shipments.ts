'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { getEffectiveUser } from '@/lib/userAuth'
import { createShipment, getLabelUrl, schedulePickup, trackShipment, type ShipmentTracking } from '@/lib/shiprocket'

export type CreateShipmentResult = { success: true; waybill: string; pickupError: string | null } | { error: string }
export type TrackShipmentResult = { success: true; tracking: ShipmentTracking } | { error: string }

// Positive number within a sane range
function parseDimension(value: FormDataEntryValue | null, min: number, max: number): number | null {
  const n = Number(String(value ?? '').trim())
  return Number.isFinite(n) && n >= min && n <= max ? n : null
}

function readParcel(formData: FormData) {
  const length = parseDimension(formData.get('length'), 1, 200)
  const width = parseDimension(formData.get('width'), 1, 200)
  const height = parseDimension(formData.get('height'), 1, 200)
  const weight = parseDimension(formData.get('weight'), 0.05, 100)
  if (!length || !width || !height || !weight) return null
  return { length, width, height, weight }
}

function refreshOrder(orderId: string) {
  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${orderId}`)
  revalidatePath('/account/orders')
}

const PARCEL_ERROR = 'Enter a valid weight (0.05-100 kg) and length/width/height (1-200 cm).'

export async function createShipmentAction(orderId: string, formData: FormData): Promise<CreateShipmentResult> {
  if (!(await isAdminAuthenticated())) return { error: UNAUTHORIZED_ERROR }

  const parcel = readParcel(formData)
  if (!parcel) return { error: PARCEL_ERROR }

  try {
    const result = await createShipment(orderId, parcel)
    refreshOrder(orderId)

    switch (result.status) {
      case 'created':
        return { success: true, waybill: result.waybill, pickupError: result.pickupError }
      case 'already_created':
        return { error: 'A shipment already exists for this order.' }
      case 'already_processing':
        return { error: 'A shipment request for this order is already in progress. Try again in a moment.' }
      case 'not_configured':
        return { error: 'Shiprocket is not configured on the server.' }
      case 'failed':
        return { error: result.error }
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Shipment creation failed unexpectedly.' }
  }
}

export async function schedulePickupAction(orderId: string): Promise<{ success: true } | { error: string }> {
  if (!(await isAdminAuthenticated())) return { error: UNAUTHORIZED_ERROR }

  const { error } = await schedulePickup(orderId)
  refreshOrder(orderId)
  return error ? { error } : { success: true }
}

export async function getShippingLabelAction(orderId: string): Promise<{ success: true; url: string } | { error: string }> {
  if (!(await isAdminAuthenticated())) return { error: UNAUTHORIZED_ERROR }

  try {
    const { data: order } = await createAdminClient()
      .from('orders')
      .select('shipment_id, awb_number')
      .eq('id', orderId)
      .maybeSingle()
    if (!order?.shipment_id || !order.awb_number) return { error: 'Create the shipment first.' }
    return { success: true, url: await getLabelUrl(order.shipment_id) }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not get the label.' }
  }
}

// Tracking is looked up by ORDER, never by a caller-supplied AWB, so nobody can use our
// Shiprocket credentials to query arbitrary shipments. Admins can track any order; customers
// only their own.
export async function trackOrderShipmentAction(orderId: string): Promise<TrackShipmentResult> {
  try {
    const admin = createAdminClient()
    const { data: order } = await admin
      .from('orders')
      .select('user_id, awb_number')
      .eq('id', orderId)
      .maybeSingle()

    if (!order?.awb_number) return { error: 'No shipment has been created for this order yet.' }

    if (!(await isAdminAuthenticated())) {
      const user = await getEffectiveUser()
      const isOwner = !!user && order.user_id === user.id
      if (!isOwner) return { error: 'You do not have access to this shipment.' }
    }

    const tracking = await trackShipment(order.awb_number)
    return { success: true, tracking }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not fetch tracking details.' }
  }
}
