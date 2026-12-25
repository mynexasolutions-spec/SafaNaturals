import { CONTACT_ADDRESS, SITE_URL } from '@/lib/seo'
import dns from 'node:dns'

try {
  dns.setDefaultResultOrder('ipv4first')
} catch {}

type SendEmailPayload = {
  /** Several addresses only for our own team: they can see each other */
  toEmail: string | string[]
  toName?: string
  replyTo?: string
  subject: string
  htmlContent: string
}

export async function sendBrevoEmail({
  toEmail,
  toName,
  replyTo,
  subject,
  htmlContent,
}: SendEmailPayload): Promise<{ success: boolean; messageId?: string; error?: string; simulated?: boolean }> {
  const apiKey = process.env.BREVO_API_KEY?.trim()
  const recipients = Array.isArray(toEmail) ? toEmail : [toEmail]
  let senderEmail = (process.env.BREVO_SENDER_EMAIL || process.env.BREVO_SENDER_MAIL)?.trim() || ''
  let senderName = process.env.BREVO_SENDER_NAME?.trim().replace(/^safa naturals$/i, 'SAFA NATURALS') || 'SAFA NATURALS'

  // Clean sender email if formatted as "Name <email@domain.com>"
  const angleMatch = senderEmail.match(/<([^>]+)>/)
  if (angleMatch) {
    const extractedName = senderEmail.replace(/<[^>]+>/, '').trim()
    if (extractedName && (!process.env.BREVO_SENDER_NAME || /^safa naturals$/i.test(process.env.BREVO_SENDER_NAME.trim()))) {
      senderName = extractedName
    }
    senderEmail = angleMatch[1].trim()
  }

  // Dev fallback when keys are not configured yet
  if (!apiKey || !senderEmail) {
    // On the live site a missing key must show as an error, not as "code sent"
    if (process.env.NODE_ENV === 'production') {
      console.error('[Brevo] BREVO_API_KEY or BREVO_SENDER_EMAIL is not configured.')
      return { success: false, error: 'Emails are not available right now. Please try again later.' }
    }
    console.warn('\n============================================================')
    console.warn('⚠️  [BREVO DEV FALLBACK] Brevo API Key or Sender Email is missing!')
    console.warn(`📩  To: ${recipients.join(', ')} (${toName || 'Customer'})`)
    console.warn(`📌  Subject: ${subject}`)
    console.warn('💡  Add BREVO_API_KEY and BREVO_SENDER_EMAIL in .env.local to send live emails.')
    console.warn('============================================================\n')
    return { success: true, simulated: true }
  }

  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        accept: 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: senderName,
          email: senderEmail,
        },
        to: recipients.map((email) => ({ email, name: toName || email.split('@')[0] })),
        ...(replyTo ? { replyTo: { email: replyTo } } : {}),
        subject,
        htmlContent,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      console.error('[Brevo API Error]', data)
      return {
        success: false,
        error: data.message || `Brevo returned status ${response.status}`,
      }
    }

    return {
      success: true,
      messageId: data.messageId,
    }
  } catch (error: any) {
    console.error('[Brevo Network Error]', error)
    return {
      success: false,
      error: error.message || 'Failed to connect to Brevo email service',
    }
  }
}

// ─────────────────────────────────────────────────────────────
// Shared email layout
// Plain solid colours + table layout only, so it renders the same in
// Gmail, Outlook and Apple Mail. No emoji, no gradients.
// ─────────────────────────────────────────────────────────────
const SUPPORT_EMAIL = 'safanaturals.in@gmail.com'
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

// User-supplied text (names, addresses, product names) must never reach the HTML raw
function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const inr = (n: number | string) => `&#8377;${Number(n).toLocaleString('en-IN')}`

function emailHeading(text: string) {
  return `<h1 style="margin: 0 0 14px 0; font-size: 22px; line-height: 1.3; font-weight: 700; color: #0B3D0B;">${text}</h1>`
}

function emailParagraph(html: string, opts: { muted?: boolean; mb?: number } = {}) {
  const color = opts.muted ? '#55624F' : '#33402F'
  const size = opts.muted ? 13 : 15
  return `<p style="margin: 0 0 ${opts.mb ?? 12}px 0; font-size: ${size}px; line-height: 1.6; color: ${color};">${html}</p>`
}

// Bulletproof button: a table cell with a solid background works in Outlook too
function emailButton(label: string, href: string) {
  return `
    <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center" style="margin: 24px auto;">
      <tr>
        <td align="center" bgcolor="#2A6E12" style="border-radius: 6px; background-color: #2A6E12;">
          <a href="${esc(href)}" target="_blank" style="display: inline-block; padding: 13px 32px; font-family: ${FONT}; font-size: 15px; font-weight: 700; color: #FFFFFF; text-decoration: none; border-radius: 6px;">${label}</a>
        </td>
      </tr>
    </table>`
}

function emailLayout({ subject, preheader, content }: { subject: string; preheader: string; content: string }) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <title>${esc(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F4E6; font-family: ${FONT}; color: #0B3D0B;">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; mso-hide: all;">${esc(preheader)}</div>
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F1F4E6;">
    <tr>
      <td align="center" style="padding: 32px 16px;">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #FFFFFF; border: 1px solid #DFE5D3; border-top: 4px solid #2A6E12; border-radius: 8px;">

          <!-- Brand -->
          <tr>
            <td align="center" style="padding: 28px 32px 8px 32px;">
              <img src="${SITE_URL}/images/safa/leaf-icon.png" width="104" height="104" alt="SAFA NATURALS" style="display: block; width: 104px; height: 104px; margin: 0 auto 8px auto; border: 0; outline: none;">
              <div style="font-size: 20px; font-weight: 700; color: #0B3D0B; letter-spacing: 0.3px;">SAFA NATURALS</div>
              <div style="font-size: 12px; color: #55624F; margin-top: 3px;">Premium Edible Seeds</div>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 24px 32px 28px 32px;">
              ${content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 20px 32px 24px 32px; background-color: #FAFAF2; border-top: 1px solid #DFE5D3; border-radius: 0 0 8px 8px;">
              <div style="font-size: 12px; line-height: 1.7; color: #55624F;">
                Need help? Write to <a href="mailto:${SUPPORT_EMAIL}" style="color: #855D00; text-decoration: none;">${SUPPORT_EMAIL}</a><br>
                <a href="${SITE_URL}" style="color: #855D00; text-decoration: none;">${SITE_URL.replace(/^https?:\/\//, '')}</a> &nbsp;&middot;&nbsp; ${CONTACT_ADDRESS}
              </div>
              <div style="font-size: 11px; color: #55624F; margin-top: 10px;">&copy; ${new Date().getFullYear()} SAFA NATURALS. All rights reserved.</div>
            </td>
          </tr>
        </table>
        <div style="max-width: 560px; font-size: 11px; line-height: 1.5; color: #55624F; text-align: center; padding-top: 14px;">
          This is an automated message about your SAFA NATURALS account or order. Please do not reply to this email.
        </div>
      </td>
    </tr>
  </table>
</body>
</html>
  `
}

// ─────────────────────────────────────────────────────────────
// OTP emails (signup + login)
// ─────────────────────────────────────────────────────────────
// The code is ONE text run (not one box per digit) so it can be selected and copied in one go.
function buildOtpEmailHtml({
  subject,
  name,
  heading,
  intro,
  otp,
  ignoreNote,
}: {
  subject: string
  name: string
  heading: string
  intro: string
  otp: string
  ignoreNote: string
}) {
  const content = `
    ${emailHeading(heading)}
    ${emailParagraph(`Hi ${esc(name) || 'there'},`)}
    ${emailParagraph(intro, { mb: 0 })}

    <table role="presentation" border="0" cellspacing="0" cellpadding="0" width="100%" style="margin-top: 24px; background-color: #FAFAF2; border: 1px solid #DFE5D3; border-radius: 8px;">
      <tr>
        <td align="center" style="padding: 20px 12px;">
          <div style="font-size: 12px; font-weight: 600; color: #55624F; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 8px;">Your verification code</div>
          <div style="font-size: 36px; line-height: 1.1; font-weight: 700; color: #0B3D0B; letter-spacing: 10px; font-family: 'Courier New', Courier, monospace; padding-left: 10px;">${esc(otp)}</div>
        </td>
      </tr>
    </table>
    <p style="margin: 14px 0 20px 0; font-size: 13px; text-align: center; color: #55624F;">This code expires in <strong style="color: #0B3D0B;">10 minutes</strong> and can be used once.</p>

    ${emailParagraph('<strong style="color: #0B3D0B;">Keep this code private.</strong> SAFA NATURALS will never ask for it over a call, WhatsApp or SMS.', { muted: true, mb: 10 })}
    ${emailParagraph(ignoreNote, { muted: true, mb: 0 })}
  `

  return emailLayout({
    subject,
    preheader: `Your SAFA NATURALS code is ${otp}. It expires in 10 minutes.`,
    content,
  })
}

/**
 * 1. Send Account Signup Verification OTP
 */
export async function sendSignupOtpEmail({
  email,
  name,
  otp,
}: {
  email: string
  name: string
  otp: string
}) {
  const subject = `${otp} is your SAFA NATURALS verification code`

  const htmlContent = buildOtpEmailHtml({
    subject,
    name,
    heading: 'Verify Your Email',
    intro:
      'Thank you for choosing SAFA NATURALS. Enter the following 6-digit code to complete your registration and activate your account:',
    otp,
    ignoreNote:
      'If you did not try to create an account, you can safely ignore this email. No account will be created without this code.',
  })

  return sendBrevoEmail({
    toEmail: email,
    toName: name,
    subject,
    htmlContent,
  })
}

/**
 * 1b. Send Login OTP
 */
export async function sendLoginOtpEmail({
  email,
  name,
  otp,
}: {
  email: string
  name: string
  otp: string
}) {
  const subject = `${otp} is your SAFA NATURALS login code`

  const htmlContent = buildOtpEmailHtml({
    subject,
    name,
    heading: 'Your Login Code',
    intro: 'Use the following 6-digit code to sign in to your SAFA NATURALS account:',
    otp,
    ignoreNote:
      'If you did not try to sign in, you can safely ignore this email. Your account stays secure and no one can log in without this code.',
  })

  return sendBrevoEmail({
    toEmail: email,
    toName: name,
    subject,
    htmlContent,
  })
}

/**
 * 2. Send Password Reset Link Email
 */
export async function sendPasswordResetEmail({
  email,
  name,
  resetUrl,
}: {
  email: string
  name?: string
  resetUrl: string
}) {
  const subject = 'Reset your SAFA NATURALS password'

  const content = `
    ${emailHeading('Reset Your Password')}
    ${emailParagraph(`Hi ${esc(name) || 'there'},`)}
    ${emailParagraph('We received a request to reset the password for your SAFA NATURALS account. Click the button below to choose a new one.', { mb: 0 })}

    ${emailButton('Reset Password', resetUrl)}

    <p style="margin: 0 0 20px 0; font-size: 13px; text-align: center; color: #55624F;">This link expires in <strong style="color: #0B3D0B;">15 minutes</strong> and can be used once.</p>

    ${emailParagraph('If the button does not work, copy and paste this link into your browser:', { muted: true, mb: 6 })}
    <div style="word-break: break-all; font-size: 12px; line-height: 1.5; background-color: #FAFAF2; border: 1px solid #DFE5D3; border-radius: 6px; padding: 10px 12px; margin-bottom: 20px;">
      <a href="${esc(resetUrl)}" style="color: #855D00; text-decoration: underline;">${esc(resetUrl)}</a>
    </div>

    ${emailParagraph('If you did not request a password reset, you can safely ignore this email. Your password will not change.', { muted: true, mb: 0 })}
  `

  const htmlContent = emailLayout({
    subject,
    preheader: 'Use this link to reset your SAFA NATURALS password. It expires in 15 minutes.',
    content,
  })

  return sendBrevoEmail({
    toEmail: email,
    toName: name,
    subject,
    htmlContent,
  })
}

/**
 * 3. Send Order Confirmation / Invoice Receipt Email
 */
export type OrderItemSummary = {
  product_name: string
  variant_name?: string | null
  quantity: number
  price_at_purchase: number
  line_total: number
}

export type OrderEmailData = {
  orderNumber: string
  customerName: string
  customerEmail: string
  customerPhone?: string
  shippingAddress: {
    address_line_1: string
    address_line_2?: string | null
    city: string
    state: string
    postal_code: string
    country?: string
  }
  items: OrderItemSummary[]
  subtotal: number
  discountAmount?: number
  couponCode?: string | null
  shippingCost: number
  totalAmount: number
  paymentMethod: string
  paymentStatus: 'paid' | 'pending'
  orderDate?: string
}

/** Items, totals and delivery address of an order */
function orderDetailsHtml(data: OrderEmailData, paymentNote: string) {
  const fullAddress = [
    esc(data.shippingAddress.address_line_1),
    esc(data.shippingAddress.address_line_2),
    `${esc(data.shippingAddress.city)}, ${esc(data.shippingAddress.state)} - ${esc(data.shippingAddress.postal_code)}`,
    esc(data.shippingAddress.country || 'India'),
  ]
    .filter(Boolean)
    .join('<br>')

  const cell = 'padding: 12px 8px; font-size: 13px; border-bottom: 1px solid #DFE5D3; vertical-align: top;'
  const itemRowsHtml = data.items
    .map(
      (item) => `
      <tr>
        <td style="${cell} color: #0B3D0B;">
          <strong>${esc(item.product_name)}</strong>
          ${item.variant_name ? `<br><span style="font-size: 12px; color: #55624F;">${esc(item.variant_name)}</span>` : ''}
        </td>
        <td align="center" style="${cell} color: #33402F;">${Number(item.quantity)}</td>
        <td align="right" style="${cell} color: #33402F;">${inr(item.price_at_purchase)}</td>
        <td align="right" style="${cell} color: #0B3D0B; font-weight: 600;">${inr(item.line_total)}</td>
      </tr>`
    )
    .join('')

  const th = 'padding: 8px; font-size: 11px; font-weight: 700; color: #55624F; text-transform: uppercase; letter-spacing: 0.8px; border-bottom: 2px solid #DFE5D3;'
  const totalRow = (label: string, value: string, strong = false) => `
      <tr>
        <td align="right" style="padding: 5px 8px; font-size: ${strong ? 15 : 13}px; ${strong ? 'font-weight: 700; color: #0B3D0B;' : 'color: #55624F;'}">${label}</td>
        <td align="right" width="110" style="padding: 5px 8px; font-size: ${strong ? 15 : 13}px; ${strong ? 'font-weight: 700; color: #0B3D0B;' : 'color: #0B3D0B;'}">${value}</td>
      </tr>`

  return `
    <div style="font-size: 12px; font-weight: 700; color: #0B3D0B; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">Order summary</div>
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
      <thead>
        <tr>
          <th align="left" style="${th}">Item</th>
          <th align="center" style="${th}">Qty</th>
          <th align="right" style="${th}">Price</th>
          <th align="right" style="${th}">Total</th>
        </tr>
      </thead>
      <tbody>${itemRowsHtml}</tbody>
    </table>

    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-top: 8px;">
      ${totalRow('Subtotal', inr(data.subtotal))}
      ${data.discountAmount && data.discountAmount > 0 ? totalRow(`Discount${data.couponCode ? ` (${esc(data.couponCode)})` : ''}`, `-${inr(data.discountAmount)}`) : ''}
      ${totalRow('Shipping', data.shippingCost === 0 ? 'Free' : inr(data.shippingCost))}
      <tr><td colspan="2" style="padding: 4px 8px 0 8px;"><div style="border-top: 1px solid #DFE5D3; height: 1px; line-height: 1px; font-size: 1px;">&nbsp;</div></td></tr>
      ${totalRow('Total', inr(data.totalAmount), true)}
    </table>
    <p style="margin: 6px 8px 0 8px; font-size: 12px; text-align: right; color: #55624F;">${paymentNote}</p>

    <table role="presentation" border="0" cellspacing="0" cellpadding="0" width="100%" style="margin-top: 24px; border: 1px solid #DFE5D3; border-radius: 8px;">
      <tr>
        <td style="padding: 14px 18px;">
          <div style="font-size: 12px; font-weight: 700; color: #0B3D0B; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px;">Delivery address</div>
          <div style="font-size: 13px; line-height: 1.6; color: #33402F;">
            <strong style="color: #0B3D0B;">${esc(data.customerName)}</strong><br>
            ${fullAddress}
            ${data.customerPhone ? `<br>Phone: ${esc(data.customerPhone)}` : ''}
          </div>
        </td>
      </tr>
    </table>
  `
}

const metaRow = (label: string, value: string) => `
    <tr>
      <td style="padding: 5px 0; font-size: 13px; color: #55624F; width: 110px;">${label}</td>
      <td style="padding: 5px 0; font-size: 13px; color: #0B3D0B; font-weight: 600;">${value}</td>
    </tr>`

export async function sendOrderConfirmationEmail(data: OrderEmailData) {
  const isPaidOnline = data.paymentStatus === 'paid'
  const subject = `Order confirmed: #${data.orderNumber} - SAFA NATURALS`
  const formattedDate =
    data.orderDate ||
    new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' })

  const paymentLabel = isPaidOnline ? 'Paid online (Razorpay)' : 'Cash on delivery'
  const paymentNote = isPaidOnline
    ? 'Payment received. Thank you.'
    : `Please keep ${inr(data.totalAmount)} ready to pay at delivery.`

  const content = `
    ${emailHeading('Thank you for your order')}
    ${emailParagraph(`Hi ${esc(data.customerName) || 'there'},`)}
    ${emailParagraph('We have received your order and our team is packing it. You can follow it any time under My Orders.', { mb: 20 })}

    <table role="presentation" border="0" cellspacing="0" cellpadding="0" width="100%" style="background-color: #FAFAF2; border: 1px solid #DFE5D3; border-radius: 8px; margin-bottom: 24px;">
      <tr>
        <td style="padding: 14px 18px;">
          <table role="presentation" border="0" cellspacing="0" cellpadding="0" width="100%">
            ${metaRow('Order number', `#${esc(data.orderNumber)}`)}
            ${metaRow('Order date', esc(formattedDate))}
            ${metaRow('Payment', paymentLabel)}
          </table>
        </td>
      </tr>
    </table>

    ${orderDetailsHtml(data, paymentNote)}

    ${emailButton('View My Order', `${SITE_URL}/account/orders`)}

    ${emailParagraph('Orders are usually dispatched within 24 to 48 hours. You can track the delivery any time from My Orders on our website.', { muted: true, mb: 0 })}
  `

  const htmlContent = emailLayout({
    subject,
    preheader: `Order #${data.orderNumber} confirmed. Total ${Number(data.totalAmount).toLocaleString('en-IN')} rupees.`,
    content,
  })

  return sendBrevoEmail({
    toEmail: data.customerEmail,
    toName: data.customerName,
    subject,
    htmlContent,
  })
}

/**
 * 4. New order email for the shop (addresses from Admin > Email Settings)
 */
export async function sendAdminOrderEmail(data: OrderEmailData, orderId: string, toEmails: string[]) {
  if (toEmails.length === 0) return { success: false, error: 'No address is set for new orders.' }

  const isPaidOnline = data.paymentStatus === 'paid'
  const amount = Number(data.totalAmount).toLocaleString('en-IN')
  const payment = isPaidOnline ? 'Paid online' : 'Cash on delivery'
  const subject = `New order #${data.orderNumber} - Rs. ${amount} (${payment})`

  const content = `
    ${emailHeading('New order received')}
    <table role="presentation" border="0" cellspacing="0" cellpadding="0" width="100%" style="background-color: #FAFAF2; border: 1px solid #DFE5D3; border-radius: 8px; margin-bottom: 24px;">
      <tr>
        <td style="padding: 14px 18px;">
          <table role="presentation" border="0" cellspacing="0" cellpadding="0" width="100%">
            ${metaRow('Order number', `#${esc(data.orderNumber)}`)}
            ${metaRow('Payment', payment)}
            ${metaRow('Customer', esc(data.customerName))}
            ${data.customerPhone ? metaRow('Phone', esc(data.customerPhone)) : ''}
            ${data.customerEmail ? metaRow('Email', esc(data.customerEmail)) : ''}
          </table>
        </td>
      </tr>
    </table>

    ${orderDetailsHtml(data, isPaidOnline ? 'Already paid online.' : `To collect at delivery: ${inr(data.totalAmount)}`)}

    ${emailButton('Open Order', `${SITE_URL}/admin/orders/${orderId}`)}
  `

  return sendBrevoEmail({
    toEmail: toEmails,
    replyTo: data.customerEmail || undefined,
    subject,
    htmlContent: emailLayout({ subject, preheader: `${data.customerName}, Rs. ${amount}, ${payment}`, content }),
  })
}

/** 5. Test from Admin > Email Settings */
export async function sendTestEmail(toEmails: string[]) {
  const subject = 'Test email from SAFA NATURALS'
  const content = `
    ${emailHeading('Emails are working')}
    ${emailParagraph('This is a test from Admin, Email Settings. New orders will be sent to this address.', { mb: 0 })}
  `
  return sendBrevoEmail({ toEmail: toEmails, subject, htmlContent: emailLayout({ subject, preheader: 'New orders will be sent to this address.', content }) })
}
