/**
 * Email codes (OTP) for sign-up and sign-in. They need Brevo, so they stay off for now and customers use
 * email + password. Set NEXT_PUBLIC_EMAIL_OTP=true together with the Brevo keys to switch them on.
 */
export const EMAIL_OTP_ENABLED = process.env.NEXT_PUBLIC_EMAIL_OTP === 'true'

export const MIN_PASSWORD_LENGTH = 8
