import { ImageResponse } from 'next/og'

export const alt = 'SAFA Naturals — Premium Edible Seeds'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** The picture shown when the website is shared on WhatsApp, Facebook, X and in Google Discover. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 90px',
          background: 'linear-gradient(135deg, #1E120D 0%, #4A2C1D 60%, #A9690A 160%)',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', fontSize: 30, letterSpacing: 8, color: '#E9A93A', fontWeight: 700 }}>
          PREMIUM EDIBLE SEEDS
        </div>
        <div style={{ display: 'flex', fontSize: 104, fontWeight: 800, marginTop: 24, lineHeight: 1.05 }}>
          <span>SAFA</span>
          <span style={{ color: '#E9A93A', marginLeft: 24 }}>Naturals</span>
        </div>
        <div style={{ display: 'flex', fontSize: 40, marginTop: 28, color: 'rgba(255,255,255,0.88)', lineHeight: 1.3 }}>
          Pumpkin, chia and sunflower seeds for a healthier you
        </div>
        <div style={{ display: 'flex', fontSize: 30, marginTop: 44, color: 'rgba(255,255,255,0.7)' }}>
          Delivered across India
        </div>
      </div>
    ),
    size
  )
}
