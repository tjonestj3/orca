import { COLUMN_TOGGLE_ID } from './page-column-toggle'

/**
 * For the session bar's script (page-pill-header): head(more), for Orca's own session bar since its Dec 2026
 * redesign, which is already one slim line (back, the open tab's title over its workspace, ⋯ and the tab count) and
 * has no New tab button to find the old two-row header by. It keeps Orca's look and only takes its place: the very
 * top of the pane under the page's own top inset, not under the camera's band the shell leaves for Orca's header,
 * clear of the folded Duo's column, with that column's toggle just before ⋯.
 */
// On Orca's one-line bar the folded Duo's toggle is one of its round buttons, mauve, just before ⋯.
export const HEAD_CSS = `[data-xeno-head] #${COLUMN_TOGGLE_ID} { width: 36px; height: 36px; min-width: 36px; border-radius: 18px; margin-right: 8px; padding: 0; border: 0; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; background-color: #c6a0f6; color: #1e1e2e; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-appearance: none; appearance: none; }`

export const PILL_HEAD = String.raw`// The box holding Orca's one-line bar under the band it leaves at the top: the nearest above the bar padded down or
// held open (the page's safe area, or its room beside the camera), else the bar's own frame's.
function padded(bar) {
  var el = bar.parentElement;
  for (var i = 0; el && el !== document.body && i < 4; i++, el = el.parentElement) {
    var cs = getComputedStyle(el);
    if (parseFloat(cs.paddingTop) > 0 || parseFloat(cs.minHeight) > bar.getBoundingClientRect().height + 1) return el;
  }
  return (bar.parentElement && bar.parentElement.parentElement) || bar.parentElement;
}
// Orca's own session bar since its Dec 2026 redesign is already one slim line (back, the tab's title, ⋯ and the tab
// count), so it keeps its look: it only goes to the very top of the pane, under the page's own top inset rather than
// the camera's band the shell gives Orca's header, clear of the folded Duo's column, with that column's toggle by ⋯.
function head(more) {
  var back = byLabel(state.pill.backLabel, state.at);
  var bar = back ? common(more, back) : null;
  if (!bar) { if (state.held.length || state.marked.length) restoreAll(); return; }
  var chrome = state.kind === 'head' && state.at && state.at.isConnected && state.at.contains(bar) ? state.at : padded(bar);
  if (!chrome) { if (state.held.length || state.marked.length) restoreAll(); return; }
  if ((state.at && state.at !== chrome) || (state.kind && state.kind !== 'head')) restoreAll();
  state.at = chrome;
  state.kind = 'head';
  state.next = [];
  mark(chrome, 'data-xeno-head', 'bar');
  stylesheet(state.headCss);
  state.marked.forEach(function (el) { if (state.next.indexOf(el) < 0) unmark(el); });
  state.marked = state.next;
  var pill = state.pill;
  set(chrome, 'padding-top', pill.top + 'px');
  set(chrome, 'min-height', '0px');
  set(chrome, 'padding-left', pill.left + 'px');
  set(chrome, 'padding-right', pill.right + 'px');
  columnToggle(pill.toggle ? more.parentElement : null);
}
`
