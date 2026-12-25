import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

export const alt = 'SAFA NATURALS — Premium Edible Seeds'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** The picture shown when the website is shared on WhatsApp, Facebook, X and in Google Discover. */
export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), 'public/images/safa/logo-on-dark.png'), 'base64')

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
          background: 'linear-gradient(135deg, #0B3D0B 0%, #175218 60%, #855D00 160%)',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', fontSize: 30, letterSpacing: 8, color: '#F3BC24', fontWeight: 700 }}>
          PREMIUM EDIBLE SEEDS
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${logo}`} alt="SAFA NATURALS" width={820} height={200} style={{ marginTop: 36 }} />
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
