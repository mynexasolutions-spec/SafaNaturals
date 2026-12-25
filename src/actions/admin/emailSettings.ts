'use server'

import { revalidatePath } from 'next/cache'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { sendTestEmail } from '@/lib/brevo'
import { writeContent } from '@/lib/contentStore'
import { getOrderNotificationEmails, MAX_ORDER_EMAILS, NOTIFICATIONS_KEY } from '@/lib/orderNotifications'

export type EmailSettingsState = { error?: string; success?: string; emails?: string[] }

export async function saveOrderEmails(_previous: EmailSettingsState, formData: FormData): Promise<EmailSettingsState> {
  if (!(await isAdminAuthenticated())) return { error: UNAUTHORIZED_ERROR }

  const emails = [...new Set(String(formData.get('emails') || '').toLowerCase().split(/[\s,;]+/).filter(Boolean))]
  if (emails.length === 0) return { error: 'Enter at least one email address.' }
  if (emails.length > MAX_ORDER_EMAILS) return { error: `Enter at most ${MAX_ORDER_EMAILS} email addresses.` }
  const invalid = emails.find((email) => email.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email))
  if (invalid) return { error: `"${invalid}" is not a valid email address.` }

  const { error } = await writeContent(NOTIFICATIONS_KEY, { order_emails: emails })
  if (error) return { error }
  revalidatePath('/admin/email-settings')
  return { success: 'Saved. New orders will be emailed to this address.', emails }
}

/** Sends to the saved addresses only. */
export async function sendTestOrderEmail(): Promise<EmailSettingsState> {
  if (!(await isAdminAuthenticated())) return { error: UNAUTHORIZED_ERROR }
  try {
    const emails = await getOrderNotificationEmails()
    if (emails.length === 0) return { error: 'Save an email address first.' }
    const result = await sendTestEmail(emails)
    if (!result.success) return { error: `The email was not sent: ${result.error}` }
    if (result.simulated) return { error: 'Brevo is not configured on the server (BREVO_API_KEY, BREVO_SENDER_EMAIL).' }
    return { success: `Test email sent to ${emails.join(', ')}. Check the spam folder too.` }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'The email could not be sent.' }
  }
}
