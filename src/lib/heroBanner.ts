/** Slider value 0-100 that lightens the dark text overlay on the hero. 40 is the standard look. */
export const DEFAULT_BANNER_VISIBILITY = 40

// Standard overlay opacities (the deep green of the theme) at each gradient stop
const MOBILE_STOPS = [1, 0.15, 0]
const DESKTOP_STOPS = [0.8, 0.35, 0]

/** 1 = standard darkness, 0 = no overlay, above 1 = darker than standard. */
function overlayScale(visibility: number) {
  const v = Math.min(100, Math.max(0, visibility))
  return (100 - v) / (100 - DEFAULT_BANNER_VISIBILITY)
}

function gradient(direction: 'to top' | 'to right', stops: number[], visibility: number) {
  const scale = overlayScale(visibility)
  const colors = stops.map((opacity) => `rgba(6, 40, 6, ${Math.min(1, opacity * scale).toFixed(3)})`)
  return `linear-gradient(${direction}, ${colors.join(', ')})`
}

/** Dark text-readability overlays for the hero, scaled by the admin's "Banner visibility" setting. */
export function getHeroOverlays(visibility: number) {
  return {
    mobile: gradient('to top', MOBILE_STOPS, visibility),
    desktop: gradient('to right', DESKTOP_STOPS, visibility),
  }
}
