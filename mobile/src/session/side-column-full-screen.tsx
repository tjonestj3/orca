import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { useSideColumnFullScreen } from '../layout/side-rail'
import { useScreenLeaving } from '../navigation/use-screen-leaving'

/**
 * While this screen is the one showing, it may take the folded Duo's status column. A screen whose
 * header the app doesn't draw (a session is the desktop's page) gets the column's own toggle.
 */
export function useSessionFullScreen(
  options: { enabled?: boolean; columnToggle?: boolean; snap?: boolean } = {}
) {
  const [focused, setFocused] = useState(false)
  useFocusEffect(
    useCallback(() => {
      setFocused(true)
      return () => setFocused(false)
    }, [])
  )
  // The toggle is drawn over the whole window: it goes as this screen starts to leave, or it would hang over the
  // screen sliding in. Full screen itself stays until it has gone, so the column doesn't come back mid-swipe.
  const leaving = useScreenLeaving()
  useSideColumnFullScreen(focused && options.enabled !== false, {
    columnToggle: options.columnToggle === true && !leaving,
    snap: options.snap
  })
}
