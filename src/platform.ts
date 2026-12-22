export function isInstalled(): boolean {
  return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches
}

export function isAppleMobile(): boolean {
  // iPads claim to be Macs, but no Mac has a touchscreen.
  const isIpad = navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1
  return isIpad || /iPhone|iPad|iPod/.test(navigator.userAgent)
}
