// Server-only. Who gets an email when an order comes in, and sending the emails of one order.

import { readContent } from '@/lib/contentStore'
import { sendAdminOrderEmail, sendOrderConfirmationEmail, type OrderEmailData } from '@/lib/brevo'

export const NOTIFICATIONS_KEY = 'notifications'
export const MAX_ORDER_EMAILS = 5

/** Addresses set in Admin > Email Settings; until then the admin login email. */
export async function getOrderNotificationEmails(): Promise<string[]> {
  const saved = (await readContent(NOTIFICATIONS_KEY)) as { order_emails?: unknown } | null
  const emails = Array.isArray(saved?.order_emails) ? saved.order_emails.filter((email): email is string => typeof email === 'string') : []
  if (emails.length > 0) return emails
  const fallback = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return fallback ? [fallback] : []
}

/**
 * Confirmation for the customer (when we know the address) and the new-order email for the shop.
 * Never throws: an email problem must not break an order that is already placed.
 */
export async function sendOrderEmails(orderId: string, order: Omit<OrderEmailData, 'customerEmail'> & { customerEmail?: string | null }) {
  const { customerEmail } = order
  const results = await Promise.allSettled([
    customerEmail ? sendOrderConfirmationEmail({ ...order, customerEmail }) : null,
    getOrderNotificationEmails().then((emails) => sendAdminOrderEmail({ ...order, customerEmail: customerEmail || '' }, orderId, emails)),
  ])
  results.forEach((result, index) => {
    const error = result.status === 'rejected' ? result.reason : result.value?.error
    if (error) console.error(`[Order emails] #${order.orderNumber}: ${index ? 'shop' : 'customer'} email failed:`, error)
  })
}
