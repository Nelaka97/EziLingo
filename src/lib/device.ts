export interface Device { type: 'phone' | 'tablet' | 'computer'; os: string; browser: string; screen: string; lang: string; zone: string; installed: boolean }

/** Reads the kind of device from what every browser tells every website. */
export function readDevice(ua: string, touch: number, width: number, height: number): Pick<Device, 'type' | 'os' | 'browser' | 'screen'> {
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1)
  const os = ipad ? 'iPadOS' : /iPhone|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /CrOS/.test(ua) ? 'ChromeOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Other'
  const type = ipad || (os === 'Android' && !/Mobile/.test(ua)) ? 'tablet' : os === 'iOS' || os === 'Android' ? 'phone' : 'computer'
  const browser = /Edg(A|iOS)?\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Other'
  return { type, os, browser, screen: `${width}×${height}` }
}
export function thisDevice(): Device {
  let zone = ''
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '' } catch { /* very old browser */ }
  return { ...readDevice(navigator.userAgent, navigator.maxTouchPoints, screen.width, screen.height), lang: navigator.language.slice(0, 20), zone: zone.slice(0, 60), installed: matchMedia('(display-mode: standalone)').matches }
}
