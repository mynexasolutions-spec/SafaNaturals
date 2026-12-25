// Client-safe (no server imports): public Shiprocket tracking page for an AWB.
export function shiprocketTrackingUrl(awb: string) {
  return `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`
}
