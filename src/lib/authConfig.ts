/**
 * Email codes (OTP) for sign-up and sign-in. They need the Brevo keys and NEXT_PUBLIC_EMAIL_OTP=true;
 * without it customers sign up with email + password only.
 */
export const EMAIL_OTP_ENABLED = process.env.NEXT_PUBLIC_EMAIL_OTP === 'true'

export const MIN_PASSWORD_LENGTH = 8
