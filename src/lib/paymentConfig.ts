/** Cash on Delivery only until Razorpay is set up. Adding its public key switches online payment on. */
export const ONLINE_PAYMENT_ENABLED = Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID)
