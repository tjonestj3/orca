import { describe, expect, it } from 'vitest'
import appJson from '../../app.json'

// Xeno is plain http on the desktop's Tailscale address (100.x, fd7a:115c:a1e0::). Without these exceptions iOS
// blocks every ping and call offer, the orb never shows and hold-to-talk does nothing. Upstream dropped them on
// 2026-11-29 (#52444); the widgets carry their own copy in targets/XenoWidgets/Info.plist.
describe('app transport security', () => {
  it('lets the app reach Xeno over Tailscale', () => {
    const ats = appJson.expo.ios.infoPlist.NSAppTransportSecurity as {
      NSExceptionDomains?: Record<string, { NSExceptionAllowsInsecureHTTPLoads?: boolean }>
    }
    for (const range of ['100.64.0.0/10', 'fd7a:115c:a1e0::/48']) {
      expect(ats.NSExceptionDomains?.[range]?.NSExceptionAllowsInsecureHTTPLoads).toBe(true)
    }
  })
})
