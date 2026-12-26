'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { ONLINE_PAYMENT_ENABLED } from '@/lib/paymentConfig'
import { isSupabaseConfigured, NOT_LIVE_YET } from '@/lib/supabase/config'
import { getBuyNowItems, getCart } from '@/actions/cart'
import type { BuyNow } from '@/lib/buyNow'
import { getShippingConfig } from '@/actions/shipping'
import { checkCoupon, findCoupon, COUPON_COOKIE } from '@/lib/couponServer'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import Razorpay from 'razorpay'
import crypto from 'crypto'
import { sendOrderEmails } from '@/lib/orderNotifications'
import { ADDRESS_TOO_SHORT, isAddressTooShort } from '@/lib/addressRules'
import { markOrderPaid, markOrderFailed, expectedAmountPaise, readOrderNotes } from '@/lib/orderPayment'
import { createReceiptToken } from '@/lib/receiptToken'
import { takeStock } from '@/lib/stock'
import { ORDER_LIMIT, tooManyRequests } from '@/lib/loginLimit'

// Initialize Razorpay
let razorpayInstance: any = null
try {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
  }
} catch {
  console.warn('Razorpay credentials missing or invalid')
}

export type ShippingAddressInput = {
  full_name: string
  phone: string
  email?: string
  address_line_1: string
  address_line_2?: string | null
  city: string
  state: string
  postal_code: string
  country?: string
}

import { getEffectiveUser } from '@/lib/userAuth'

export async function createOrder(
  addressInput: string | ShippingAddressInput,
  paymentMethod: 'COD' | 'RAZORPAY',
  buyNow: BuyNow | null = null,
  /** The total on the customer's screen */
  shownTotal?: number
) {
  if (!isSupabaseConfigured) return { success: false, error: NOT_LIVE_YET.order }

  try {
    if (paymentMethod === 'RAZORPAY' && !ONLINE_PAYMENT_ENABLED) {
      return { success: false, error: 'Online payment is not available yet. Please choose Cash on Delivery.' }
    }

    if (paymentMethod !== 'COD' && paymentMethod !== 'RAZORPAY') {
      return { success: false, error: 'Invalid payment method.' }
    }

    const adminClient = createAdminClient()

    // 1. Check user authentication via JWT / direct DB session
    const user = await getEffectiveUser()

    // 2. Fetch the items: the whole cart, or only the Buy Now product (prices always come from the database)
    const cartRes = buyNow ? await getBuyNowItems(buyNow) : await getCart()
    const items = cartRes.items || []

    if (items.length === 0) {
      return {
        success: false,
        error: buyNow ? 'This product is no longer available.' : 'Your cart is empty. Please add items to proceed.',
      }
    }

    // 3. Resolve shipping address snapshot
    let shippingAddressSnapshot: any = null
    let addressId: string | null = null

    if (typeof addressInput === 'string') {
      // Saved address selected by ID
      addressId = addressInput
      if (!user) {
        return { success: false, error: 'Session expired. Please re-enter your address.' }
      }

      const { data: address } = await adminClient
        .from('addresses')
        .select('*')
        .eq('id', addressInput)
        .eq('user_id', user.id)
        .single()

      if (!address) {
        return { success: false, error: 'Invalid shipping address selected.' }
      }

      if (isAddressTooShort(address.address_line_1, address.address_line_2)) {
        return { success: false, error: ADDRESS_TOO_SHORT }
      }

      shippingAddressSnapshot = {
        full_name: address.full_name,
        phone: address.phone,
        email: user.email || '',
        address_line_1: address.address_line_1,
        address_line_2: address.address_line_2 || null,
        city: address.city,
        state: address.state,
        postal_code: address.postal_code,
        country: address.country || 'India',
      }
    } else {
      // Direct Address Form Input
      if (!addressInput.full_name || !addressInput.phone || !addressInput.address_line_1 || !addressInput.city || !addressInput.state?.trim() || !addressInput.postal_code) {
        return { success: false, error: 'Please fill in all required shipping fields.' }
      }

      // 1. Full name validation: At least 3 letters, alphabetic & spaces only
      const trimmedName = (addressInput.full_name || '').trim()
      if (!/^[a-zA-Z\s.']{3,60}$/.test(trimmedName)) {
        return { 
          success: false, 
          error: 'Please enter a valid full name (at least 3 alphabetic characters, no numbers or special symbols).' 
        }
      }

      // 2. Indian mobile number validation: strictly 10 digits starting with 6, 7, 8, or 9
      const cleanPhone = (addressInput.phone || '').trim().replace(/\D/g, '')
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        return { 
          success: false, 
          error: 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.' 
        }
      }

      // 3. Street Address validation: long enough for the courier
      const trimmedAddress1 = (addressInput.address_line_1 || '').trim()
      if (isAddressTooShort(trimmedAddress1, addressInput.address_line_2)) {
        return { success: false, error: ADDRESS_TOO_SHORT }
      }

      // 4. PIN code validation
      const cleanPin = (addressInput.postal_code || '').trim()
      if (!/^\d{6}$/.test(cleanPin)) {
        return { success: false, error: 'Please enter a valid 6-digit Indian PIN code.' }
      }

      shippingAddressSnapshot = {
        full_name: trimmedName,
        phone: cleanPhone,
        email: addressInput.email?.trim() || user?.email || '',
        address_line_1: trimmedAddress1,
        address_line_2: addressInput.address_line_2?.trim() || null,
        city: addressInput.city.trim(),
        state: addressInput.state.trim(),
        postal_code: cleanPin,
        country: addressInput.country || 'India',
      }

      // If user is logged in, optionally save this address for future 1-click checkout
      if (user) {
        try {
          const { data: savedAddr } = await adminClient
            .from('addresses')
            .insert([{
              user_id: user.id,
              full_name: shippingAddressSnapshot.full_name,
              phone: shippingAddressSnapshot.phone,
              address_line_1: shippingAddressSnapshot.address_line_1,
              address_line_2: shippingAddressSnapshot.address_line_2,
              city: shippingAddressSnapshot.city,
              state: shippingAddressSnapshot.state,
              postal_code: shippingAddressSnapshot.postal_code,
              country: 'India',
              is_default: false,
            }])
            .select('id')
            .single()

          if (savedAddr) {
            addressId = savedAddr.id
          }
        } catch (e) {
          console.warn('Could not auto-save address for user:', e)
        }
      }
    }

    // 4. Only a signed-in customer gets the order in their account. Emails are not verified yet, so an order is
    //    never attached to an account just because the same email was typed at checkout.
    const targetUserId: string | null = user?.id ?? null
    const checkoutEmail = shippingAddressSnapshot.email?.trim().toLowerCase()

    // 5. Verify stock availability and calculate totals securely
    let subtotal = 0
    const unitsWanted = new Map<string, number>()
    const orderItemsToInsert: any[] = []

    for (const item of items) {
      const variant: any = item.product_variants
      if (!variant) {
        return { success: false, error: 'One or more cart items are no longer available.' }
      }

      const product = Array.isArray(variant.products) ? variant.products[0] : variant.products
      if (variant.is_active === false || !product || product.is_active === false) {
        return {
          success: false,
          error: `"${product?.name || 'An item'} (${variant.variant_name})" is no longer available.${buyNow ? '' : ' Please remove it from your cart.'}`,
        }
      }

      const currentStock = Number(variant.stock_quantity ?? 0)
      const requestedQty = Number(item.quantity || 1)

      if (!Number.isInteger(requestedQty) || requestedQty < 1) {
        return { success: false, error: 'Cart quantities must be positive whole numbers.' }
      }

      // Stock check: Prevent overselling
      unitsWanted.set(variant.id, (unitsWanted.get(variant.id) ?? 0) + requestedQty)
      if (currentStock < unitsWanted.get(variant.id)!) {
        return {
          success: false,
          error: currentStock === 0
            ? `Sorry, "${product?.name || 'Product'} (${variant.variant_name})" is currently out of stock.`
            : `Only ${currentStock} unit(s) remaining for "${product?.name || 'Product'} (${variant.variant_name})". Please ${buyNow ? 'choose a smaller quantity' : 'update your cart'}.`
        }
      }

      const price = Number(variant.price || 0)
      const lineTotal = price * requestedQty

      subtotal += lineTotal

      orderItemsToInsert.push({
        product_id: product?.id || variant.product_id,
        variant_id: variant.id,
        product_name: product?.name || 'SAFA NATURALS product',
        variant_name: variant.variant_name || 'Standard Pack',
        price_at_purchase: price,
        quantity: requestedQty,
        line_total: lineTotal,
      })
    }

    if (orderItemsToInsert.length === 0) {
      return { success: false, error: 'Your cart contains no purchasable items.' }
    }

    const shippingConfig = await getShippingConfig()
    // Free delivery is decided on the cart value before any coupon discount
    const shipping_cost = subtotal >= shippingConfig.free_shipping_threshold ? 0 : shippingConfig.standard_shipping_cost

    // Coupon: re-validated here (never trust the cart screen). If it stopped being valid
    // (expired, limit reached, cart changed) the order is NOT placed, so the customer is never
    // charged a different amount than the one they saw.
    let couponCode: string | null = null
    let discount_amount = 0
    const appliedCouponCode = (await cookies()).get(COUPON_COOKIE)?.value
    // Same rule as the checkout screen: a cart coupon that needs a bigger order is not used for a single product
    const couponWaits =
      !!buyNow && !!appliedCouponCode && subtotal < Number((await findCoupon(adminClient, appliedCouponCode))?.min_order_amount ?? 0)
    if (appliedCouponCode && !couponWaits) {
      const couponResult = await checkCoupon(adminClient, appliedCouponCode, subtotal, {
        userId: targetUserId,
        email: checkoutEmail,
      })
      if (!couponResult.ok) {
        ;(await cookies()).delete(COUPON_COOKIE)
        return {
          success: false,
          error: `Coupon ${appliedCouponCode} could not be applied: ${couponResult.error} It has been removed - please review your total and place the order again.`,
        }
      }
      couponCode = couponResult.coupon.code
      discount_amount = couponResult.discount
    }

    const total_amount = subtotal - discount_amount + shipping_cost

    // The cart, coupon or a price can change in another tab: never place an order for a total the customer did not see
    if (typeof shownTotal === 'number' && expectedAmountPaise(shownTotal) !== expectedAmountPaise(total_amount)) {
      return {
        success: false,
        totalChanged: true,
        error: 'Your order has changed since this page was opened. The new total is now shown. Please check it and place the order again.',
      }
    }

    // Razorpay does not accept less than 1 rupee, e.g. after a 100% coupon
    if (paymentMethod === 'RAZORPAY' && total_amount < 1) {
      return { success: false, error: 'There is nothing to pay online for this order. Please select Cash on Delivery (COD) to place it.' }
    }

    if (await tooManyRequests(ORDER_LIMIT)) {
      return { success: false, error: 'Too many orders were placed from your network. Please try again in an hour or contact us.' }
    }

    // Generate readable order number
    const order_number = `AS-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`
    const actualPaymentMethod = paymentMethod === 'RAZORPAY' ? 'Online Payment (Razorpay)' : 'Cash on Delivery (COD)'

    // 6. Insert Order via Admin Client to prevent any RLS issues
    const { data: order, error: orderError } = await adminClient
      .from('orders')
      .insert([{
        order_number,
        user_id: targetUserId,
        address_id: addressId,
        shipping_address: shippingAddressSnapshot,
        subtotal,
        shipping_cost,
        total_amount,
        // Only sent when a coupon was used, so ordering keeps working even before the coupons migration is run
        ...(couponCode ? { coupon_code: couponCode, discount_amount } : {}),
        payment_status: 'pending',
        order_status: 'pending',
        payment_method: actualPaymentMethod,
      }])
      .select('id, order_number')
      .single()

    if (orderError || !order) {
      console.error('Failed to create order:', orderError)
      return { success: false, error: orderError?.message || 'Failed to place order. Please try again.' }
    }

    // 7. Insert Order Items
    const itemsWithOrderId = orderItemsToInsert.map(item => ({
      ...item,
      order_id: order.id,
    }))

    const { error: itemsError } = await adminClient
      .from('order_items')
      .insert(itemsWithOrderId)

    if (itemsError) {
      console.error('Failed to insert order items:', itemsError)
      await adminClient.from('orders').delete().eq('id', order.id)
      return { success: false, error: 'Order item processing failed. Please contact support.' }
    }

    // 8. Take the packs out of stock (COD only). Online orders reserve nothing
    // until the payment is confirmed, so abandoned/failed payments never hold stock;
    // markOrderPaid deducts it once Razorpay confirms the payment.
    if (paymentMethod === 'COD' && !(await takeStock(adminClient, orderItemsToInsert))) {
      await adminClient.from('orders').delete().eq('id', order.id)
      return {
        success: false,
        error: buyNow
          ? 'Sorry, someone just bought the last packs of this product.'
          : 'Sorry, someone just bought the last packs of an item in your cart. Please check your cart and try again.',
      }
    }

    revalidatePath('/shop')
    revalidatePath('/cart')
    revalidatePath('/admin/products')

    // 8. Handle Payment Method Specific Logic
    if (paymentMethod === 'RAZORPAY') {
      if (!razorpayInstance) {
        await adminClient.from('orders').delete().eq('id', order.id)
        return { 
          success: false, 
          error: 'Online Payment Gateway is currently under maintenance. Please select Cash on Delivery (COD) to place your order!' 
        }
      }

      try {
        const options = {
          amount: Math.round(total_amount * 100),
          currency: 'INR',
          receipt: order.id,
          payment_capture: 1,
          // Lets the webhook find the order even without the saved Razorpay order id
          notes: { internal_order_id: order.id, order_number: order.order_number, ...(buyNow ? { buy_now: '1' } : {}), ...(couponCode ? { coupon: couponCode } : {}) },
        }

        const rzpOrder = await razorpayInstance.orders.create(options)

        // Save razorpay_order_id immediately so webhook and callbacks can match it reliably
        const { error: linkError } = await adminClient
          .from('orders')
          .update({ razorpay_order_id: rzpOrder.id })
          .eq('id', order.id)

        // Never open the payment window for an order we could not match the payment to
        if (linkError) throw new Error(`Could not save the Razorpay order id: ${linkError.message}`)

        return {
          success: true,
          isRazorpay: true,
          razorpayOrderId: rzpOrder.id,
          razorpayKeyId: process.env.RAZORPAY_KEY_ID,
          orderId: order.id,
          orderNumber: order.order_number,
          amount: options.amount,
        }
      } catch (err: any) {
        console.error('Razorpay Error:', err)
        await adminClient.from('orders').delete().eq('id', order.id)
        return { 
          success: false, 
          error: 'Online payment could not be initialized. Please choose Cash on Delivery (COD).' 
        }
      }
    }

    // 9. COD Flow: Clear cart (a Buy Now order leaves it as it is)
    if (user && !buyNow) {
      await adminClient
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)
    }

    // Clear guest cart cookie (and the used coupon)
    try {
      const cookieStore = await cookies()
      if (!buyNow) cookieStore.delete('guest_cart')
      if (!buyNow || couponCode) cookieStore.delete(COUPON_COOKIE)
    } catch (e) {
      console.warn('Could not clear guest cart cookie:', e)
    }

    // 10. Emails for the customer and the shop
    await sendOrderEmails(order.id, {
      orderNumber: order.order_number,
      customerName: shippingAddressSnapshot?.full_name || 'Valued Customer',
      customerEmail: shippingAddressSnapshot?.email || user?.email,
      customerPhone: shippingAddressSnapshot?.phone,
      shippingAddress: shippingAddressSnapshot || {
        address_line_1: '',
        city: '',
        state: '',
        postal_code: '',
      },
      items: orderItemsToInsert.map(item => ({
        product_name: item.product_name,
        variant_name: item.variant_name,
        quantity: item.quantity,
        price_at_purchase: item.price_at_purchase,
        line_total: item.line_total,
      })),
      subtotal,
      discountAmount: discount_amount,
      couponCode,
      shippingCost: shipping_cost,
      totalAmount: total_amount,
      paymentMethod: 'Cash on Delivery (COD)',
      paymentStatus: 'pending',
    })

    revalidatePath('/cart')
    revalidatePath('/checkout')
    revalidatePath('/account/orders')
    revalidatePath('/admin/orders')

    return {
      success: true,
      isRazorpay: false,
      order_number: order.order_number,
      orderId: order.id,
    }
  } catch (error: any) {
    console.error('Checkout error:', error)
    return { success: false, error: error.message || 'Something went wrong while placing your order.' }
  }
}

export async function verifyRazorpayPayment(
  razorpay_payment_id: string,
  razorpay_order_id: string,
  razorpay_signature: string,
  internal_order_id: string
): Promise<{ success: true; receiptToken: string } | { success: false; error: string }> {
  const failure = { success: false as const, error: 'Payment verification failed. If money was deducted, your order will be confirmed automatically.' }

  try {
    const secret = process.env.RAZORPAY_KEY_SECRET
    if (!secret) return { success: false, error: 'Razorpay secret not configured' }

    if (
      typeof razorpay_payment_id !== 'string' ||
      typeof razorpay_order_id !== 'string' ||
      typeof razorpay_signature !== 'string' ||
      typeof internal_order_id !== 'string'
    ) {
      return failure
    }

    // 1. Signature proves Razorpay issued this payment for this Razorpay order
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')

    const sigBuf = Buffer.from(razorpay_signature, 'utf8')
    const expBuf = Buffer.from(expected, 'utf8')
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return failure
    }

    // 2. The Razorpay order must be the one we created for THIS internal order.
    //    (Stops a valid payment for a cheap order being replayed against another.)
    const adminClient = createAdminClient()
    const { data: order } = await adminClient
      .from('orders')
      .select('id, order_number, total_amount, razorpay_order_id')
      .eq('id', internal_order_id)
      .maybeSingle()

    if (!order || order.razorpay_order_id !== razorpay_order_id) {
      return failure
    }

    // 3. Confirm with Razorpay itself that the payment belongs to this order,
    //    was for the full amount, and actually succeeded.
    if (!razorpayInstance) return failure
    const payment = await razorpayInstance.payments.fetch(razorpay_payment_id).catch(() => null)

    if (
      !payment ||
      payment.order_id !== razorpay_order_id ||
      payment.currency !== 'INR' ||
      Number(payment.amount) !== expectedAmountPaise(order.total_amount) ||
      !['captured', 'authorized'].includes(payment.status)
    ) {
      return failure
    }

    // 4. Apply exactly once (the webhook may race us; only one wins)
    const result = await markOrderPaid(adminClient, order.id, razorpay_payment_id)
    if (result.error) {
      console.error('Failed to update order status:', result.error)
      return { success: false, error: 'Failed to update order payment status' }
    }

    // Clear the buyer's cart, unless this was a Buy Now order. If Razorpay cannot tell us, the cart is kept.
    const notes = await readOrderNotes(razorpay_order_id)
    const cartWasOrdered = !!notes && !notes.buy_now
    const user = await getEffectiveUser()
    if (user && cartWasOrdered) {
      await adminClient.from('cart_items').delete().eq('user_id', user.id)
    }

    const cookieStore = await cookies()
    if (cartWasOrdered) cookieStore.delete('guest_cart')
    if (cartWasOrdered || notes?.coupon) cookieStore.delete(COUPON_COOKIE)

    revalidatePath('/shop')
    revalidatePath('/cart')
    revalidatePath('/checkout')
    revalidatePath('/account/orders')
    revalidatePath('/admin/orders')
    revalidatePath('/admin/products')

    // Lets this browser (even a guest) see its own payment details on the success page
    return { success: true, receiptToken: createReceiptToken(order.order_number) }
  } catch (err: any) {
    console.error('Payment verification error:', err)
    return failure
  }
}

/**
 * Called by the browser when Razorpay reports that a payment attempt FAILED (card declined,
 * UPI failure, ...). Marks the order "failed" straight away instead of waiting for the webhook.
 * Needs both ids of the same order, only ever moves pending -> failed, and a later successful
 * payment still turns the order to paid.
 */
export async function reportPaymentFailure(internal_order_id: string, razorpay_order_id: string) {
  try {
    if (typeof internal_order_id !== 'string' || typeof razorpay_order_id !== 'string') return { success: false }

    const adminClient = createAdminClient()
    const { data: order } = await adminClient
      .from('orders')
      .select('id, razorpay_order_id')
      .eq('id', internal_order_id)
      .maybeSingle()

    if (!order || order.razorpay_order_id !== razorpay_order_id) return { success: false }

    const { error } = await markOrderFailed(adminClient, order.id)
    if (error) return { success: false }

    revalidatePath('/admin/orders')
    revalidatePath('/admin')
    return { success: true }
  } catch (err) {
    console.error('reportPaymentFailure error:', err)
    return { success: false }
  }
}