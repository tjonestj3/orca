import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode
} from 'react'
import {
  Animated,
  LayoutAnimation,
  StyleSheet,
  useWindowDimensions,
  type LayoutAnimationConfig
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReservedRegions } from './reserved-regions'
import {
  currentSoftKeyboardHeight,
  subscribeSoftKeyboard
} from '../platform/keyboard/keyboard-occlusion'
import {
  getSideRailStrip,
  hasTerminalDirectionPadSpace,
  sideRailStripAboveKeyboard,
  type SideRailStrip
} from './side-rail-strip'
import { createRailStore } from './side-rail-store'
import {
  COLUMN_TOGGLE_SLOT,
  columnToggleSlot,
  extendedColumnSide,
  foldedFullScreen,
  useFoldedFullScreen
} from './folded-full-screen'
import { ColumnToggle } from './column-toggle'
import { noteLayout, rect } from './layout-notes'

type RailStore = ReturnType<typeof createRailStore>

/** Screens easing out over the column or back, and the rail fading in, rather than jumping. */
const COLUMN_EASE_MS = 220
const COLUMN_EASE: LayoutAnimationConfig = {
  duration: COLUMN_EASE_MS,
  update: { type: 'easeInEaseOut' }
}

/**
 * Animates the layout change the column switching sides of full screen makes; nothing else. Not while a web page
 * shows (a session is the desktop's page): its view, eased, is resized every frame and the page lays itself out
 * again each time, which stutters, so it's resized once.
 */
function useEasedColumnChange(extendedSide: string | null, ease: boolean) {
  const [shown, setShown] = useState(extendedSide)
  if (shown !== extendedSide) {
    setShown(extendedSide)
    if (ease) {
      LayoutAnimation.configureNext(COLUMN_EASE)
    }
  }
}

function FadeIn({ style, children }: { style: object; children: ReactNode }) {
  const [opacity] = useState(() => new Animated.Value(0))
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: COLUMN_EASE_MS,
      useNativeDriver: true
    }).start()
  }, [opacity])
  return <Animated.View style={[style, { opacity }]}>{children}</Animated.View>
}

/** The device's status column, whether screens draw in it or extend over it. */
export type SideColumn = {
  side: SideRailStrip['side']
  width: number
  extended: boolean
}

const SideRailStoreContext = createContext<{
  directionPadAvailable: boolean
  store: RailStore
  column: SideColumn | null
  /** Each screen asking to extend over the column holds one; returns its release. */
  requestFullScreen: (options: FullScreenOptions) => () => void
} | null>(null)

const SideRailStripContext = createContext<SideRailStrip | null>(null)

type FullScreenOptions = {
  /** The screen's header isn't the app's (a session is the desktop's page), so the column holds its toggle. */
  columnToggle?: boolean
  /** The screen is a web page, which is resized at once rather than eased (see useEasedColumnChange). */
  snap?: boolean
}

/**
 * The status column's side and width once seen. iOS stops reporting it while the status bar is hidden
 * and as the app comes back from the background, so the last one seen stands for it.
 */
function useRememberedColumn(strip: SideRailStrip | null) {
  const [seen, setSeen] = useState<Pick<SideRailStrip, 'side' | 'width'> | null>(null)
  useEffect(() => {
    if (strip && (strip.side !== seen?.side || strip.width !== seen.width)) {
      setSeen({ side: strip.side, width: strip.width })
    }
  }, [strip, seen])
  return strip ?? seen
}

function useFullScreenRequests() {
  const [counts, setCounts] = useState({ all: 0, toggle: 0, snap: 0 })
  const request = useMemo(
    () => (options: FullScreenOptions) => {
      const toggle = options.columnToggle ? 1 : 0
      const snap = options.snap ? 1 : 0
      setCounts((n) => ({ all: n.all + 1, toggle: n.toggle + toggle, snap: n.snap + snap }))
      let released = false
      return () => {
        if (!released) {
          released = true
          // A moment later, so a screen taking over (a session back to Home) asks before this one lets go,
          // and the column doesn't come back for a frame between them.
          setTimeout(() =>
            setCounts((n) => ({ all: n.all - 1, toggle: n.toggle - toggle, snap: n.snap - snap }))
          )
        }
      }
    },
    []
  )
  return [counts.all > 0, counts.toggle > 0, counts.snap > 0, request] as const
}

/**
 * Lets one screen draw controls in a side inset strip the screens are laid out clear of, such as
 * the iPhone Duo's status column. Sits outside `SideSafeArea`, which insets every screen out of it.
 */
export function SideRailProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createRailStore)
  const [keyboard, setKeyboard] = useState(0)
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const { occlusions, hasFoldDivision } = useReservedRegions()
  const unoccludedStrip = useMemo(
    () => getSideRailStrip({ windowWidth: width, windowHeight: height, insets, occlusions }),
    [width, height, insets, occlusions]
  )
  // Keyboard clipping changes what fits now, not this device's shortcut defaults.
  const directionPadAvailable =
    hasFoldDivision === true || hasTerminalDirectionPadSpace(unoccludedStrip)
  useEffect(() => void foldedFullScreen.load(), [])
  const remembered = useRememberedColumn(unoccludedStrip)
  const [requested, toggleWanted, snapWanted, requestFullScreen] = useFullScreenRequests()
  const extendedSide = extendedColumnSide({
    requested,
    fullScreen: useFoldedFullScreen(),
    column: remembered
  })
  useEasedColumnChange(extendedSide, !snapWanted)
  const column = useMemo(
    () =>
      remembered && (unoccludedStrip || extendedSide)
        ? {
            side: remembered.side,
            width: remembered.width,
            extended: extendedSide !== null
          }
        : null,
    [remembered, unoccludedStrip, extendedSide]
  )
  // Landscape, the keyboard covers the strip's bottom; the rail then holds fewer keys, not hidden ones.
  const strip = useMemo(
    () => (unoccludedStrip ? sideRailStripAboveKeyboard(unoccludedStrip, keyboard) : null),
    [unoccludedStrip, keyboard]
  )
  const toggleSlot = columnToggleSlot({ wanted: toggleWanted, column, strip })
  // Extended, no screen draws in the column: the keys go back to the bottom row and Xeno to its bubble.
  // Otherwise a toggle heading the rail takes its top, and the rail starts below it.
  const railStrip = useMemo(
    () =>
      extendedSide || !strip
        ? null
        : toggleSlot
          ? {
              ...strip,
              top: strip.top + COLUMN_TOGGLE_SLOT,
              height: strip.height - COLUMN_TOGGLE_SLOT
            }
          : strip,
    [extendedSide, strip, toggleSlot]
  )
  useEffect(() => {
    noteLayout('rail', {
      window: `${Math.round(width)}x${Math.round(height)}`,
      insets: `${Math.round(insets.left)},${Math.round(insets.right)}`,
      occlusions: occlusions.map(rect).join(' | '),
      fold: hasFoldDivision,
      strip: unoccludedStrip
        ? `${unoccludedStrip.side} ${Math.round(unoccludedStrip.width)}`
        : 'none',
      column: column
        ? `${column.side} ${Math.round(column.width)}${column.extended ? ' extended' : ''}`
        : 'none',
      fullScreenAsked: requested
    })
  }, [width, height, insets, occlusions, hasFoldDivision, unoccludedStrip, column, requested])
  const storeValue = useMemo(
    () => ({ directionPadAvailable, store, column, requestFullScreen }),
    [directionPadAvailable, store, column, requestFullScreen]
  )
  // Keep one stable provider element around children so fold/rotation strip toggles never remount the navigator.
  return (
    <SideRailStoreContext.Provider value={storeValue}>
      <SideRailStripContext.Provider value={railStrip}>
        {unoccludedStrip !== null ? <SideRailKeyboardObserver onChange={setKeyboard} /> : null}
        {children}
        <SideRailOutlet />
        {toggleSlot && column ? <ColumnToggle slot={toggleSlot} extended={column.extended} /> : null}
      </SideRailStripContext.Provider>
    </SideRailStoreContext.Provider>
  )
}

// Subscribe to keyboard occlusion only when a side strip exists so portrait phones never re-render on keyboard events.
function SideRailKeyboardObserver({ onChange }: { onChange: (height: number) => void }) {
  useEffect(() => {
    onChange(Math.max(0, currentSoftKeyboardHeight()))
    const unsubscribe = subscribeSoftKeyboard(
      (height) => onChange(Math.max(0, height)),
      () => onChange(0)
    )
    return () => {
      unsubscribe()
      onChange(0)
    }
  }, [onChange])
  return null
}

function SideRailOutlet() {
  const store = useContext(SideRailStoreContext)?.store
  const strip = useContext(SideRailStripContext)
  const content = useSyncExternalStore(
    store?.subscribe ?? (() => () => undefined),
    () => store?.read() ?? null
  )
  const pinned = useSyncExternalStore(
    store?.subscribe ?? (() => () => undefined),
    () => store?.readTop() ?? null
  )
  if (!strip || (!content && !pinned)) {
    return null
  }
  return (
    <FadeIn
      style={[
        styles.outlet,
        { width: strip.width, top: strip.top, bottom: strip.bottom },
        strip.side === 'right' ? { right: 0 } : { left: 0 }
      ]}
    >
      {pinned}
      {content?.node}
    </FadeIn>
  )
}

/** The status column this window has, drawn in or extended over; null for a window without one. */
export function useSideColumn(): SideColumn | null {
  return useContext(SideRailStoreContext)?.column ?? null
}

/** Asks for the folded Duo's status column while `active`, when full screen when folded is on. */
export function useSideColumnFullScreen(active: boolean, options: FullScreenOptions = {}): void {
  const request = useContext(SideRailStoreContext)?.requestFullScreen
  const columnToggle = options.columnToggle === true
  const snap = options.snap === true
  useEffect(
    () => (active && request ? request({ columnToggle, snap }) : undefined),
    [active, request, columnToggle, snap]
  )
}

/** The side strip this window has to draw in; null for a window without one, or one extended over. */
export function useSideRailStrip(): SideRailStrip | null {
  return useContext(SideRailStripContext)
}

export function useSideRailDirectionPadAvailable(): boolean {
  return useContext(SideRailStoreContext)?.directionPadAvailable ?? false
}

/** Draws `node` in the side strip while this screen is mounted; null draws nothing. */
export function useSideRailContent(node: ReactNode | null): void {
  // The store outlives strip changes, which replace the strip context; re-registering on them would flash the rail.
  const store = useContext(SideRailStoreContext)?.store
  const [owner] = useState(() => Symbol('side-rail-owner'))
  useEffect(() => {
    if (!store || node === null) {
      return
    }
    store.show(owner, node)
    return () => store.hide(owner)
  }, [store, owner, node])
}

const styles = StyleSheet.create({
  outlet: { position: 'absolute' }
})

/** The app-wide pinned control, for a screen's controls to start with so it never takes their room. */
export function useSideRailPinnedNode(): ReactNode | null {
  const store = useContext(SideRailStoreContext)?.store
  return useSyncExternalStore(
    store?.subscribe ?? (() => () => undefined),
    () => store?.readPinned() ?? null
  )
}

/** Whether a screen has its own controls in the strip right now. */
export function useSideRailHasContent(): boolean {
  const store = useContext(SideRailStoreContext)?.store
  return useSyncExternalStore(
    store?.subscribe ?? (() => () => undefined),
    () => store?.read() != null
  )
}

/** Keeps `node` in the side strip on every screen: at the top, or first among the screen's own controls; null removes it. */
export function useSideRailPinned(node: ReactNode | null): void {
  const store = useContext(SideRailStoreContext)?.store
  useEffect(() => {
    if (!store) {
      return
    }
    store.pin(node)
    return () => store.pin(null)
  }, [store, node])
}
