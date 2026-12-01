import { useSyncExternalStore } from 'react'
import {
  getMobileColorScheme,
  getMobilePaletteKey,
  paletteForKey,
  subscribeMobileColorScheme,
  type MobileColorScheme,
  type MobilePalette,
  type MobilePaletteKey
} from './mobile-theme'

export function useMobileColorScheme(): MobileColorScheme {
  // The dark theme changes the palette without changing the scheme: repaint on it too.
  useSyncExternalStore(subscribeMobileColorScheme, getMobilePaletteKey)
  return useSyncExternalStore(subscribeMobileColorScheme, getMobileColorScheme)
}

/** The painted palette's key: the scheme, or the dark theme while it's dark. */
export function useMobilePaletteKey(): MobilePaletteKey {
  return useSyncExternalStore(subscribeMobileColorScheme, getMobilePaletteKey)
}

// One frozen palette per scheme and dark theme, so a change is a new value React Compiler can track.
export function useMobileColors(): MobilePalette {
  return paletteForKey(useMobilePaletteKey())
}
