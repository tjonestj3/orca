/**
 * More room for an agent's question in a session. Orca's page caps the question card at 60% of the chat's space, so some of it stays in view, and cuts each option's description at three lines; on a phone that
 * means scrolling a small window through long options, and options read in part. While a question shows (found by
 * its options, which are radio buttons or checkboxes), the page script lets the card take most of that space and
 * shows descriptions whole. Nothing changes on the desktop: the page is its own, restyled from outside.
 */
export const QUESTION_ROOM_SHARE = 0.92

export const PAGE_QUESTION_ROOM = String.raw`(function () {
var state = window.__xenoQuestionRoom || (window.__xenoQuestionRoom = {});
function capped(el) {
  var cap = getComputedStyle(el).maxHeight;
  return cap && cap !== 'none';
}
// The space the card can have: from the top of the chat (below the session bar, where it floats over the chat) to
// the card's bottom edge, which stays put above the composer as the card grows or shrinks. Not the box around the
// card: on Orca's Dec 2026 page that box is only as tall as the card, so a share of it shrank the card at every check.
function space(slot) {
  var bottom = slot.getBoundingClientRect().bottom;
  var chat = document.querySelector('[data-testid="native-chat-view"]');
  if (!chat) return slot.parentElement.getBoundingClientRect().height;
  var top = chat.getBoundingClientRect().top;
  document.querySelectorAll('[data-xeno-pill="bar"]').forEach(function (bar) {
    var r = bar.getBoundingClientRect();
    if (r.width > 0) top = Math.max(top, r.bottom);
  });
  return Math.max(0, bottom - top);
}
function widen(option) {
  var slot = option.parentElement;
  while (slot && slot !== document.body && !capped(slot)) slot = slot.parentElement;
  if (!slot || slot === document.body || !slot.parentElement) return;
  var room = Math.round(space(slot) * ${QUESTION_ROOM_SHARE});
  if (room > 0 && slot.style.getPropertyValue('max-height') !== room + 'px') {
    slot.style.setProperty('max-height', room + 'px', 'important');
  }
}
function unclamp(option) {
  option.querySelectorAll('*').forEach(function (el) {
    if (el.style.getPropertyValue('-webkit-line-clamp') === 'unset') return;
    var clamp = getComputedStyle(el).getPropertyValue('-webkit-line-clamp');
    if (clamp && clamp !== 'none' && clamp !== 'unset') {
      el.style.setProperty('-webkit-line-clamp', 'unset', 'important');
      el.style.setProperty('overflow', 'visible', 'important');
    }
  });
}
function check() {
  state.pending = false;
  var options = Array.prototype.filter.call(
    document.querySelectorAll('[role="radio"],[role="checkbox"]'),
    function (el) { var r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > window.innerHeight / 3; }
  );
  if (options.length === 0) return;
  widen(options[0]);
  options.forEach(unclamp);
}
// At once when there's been no check for a quarter second (the keyboard closing, a message sent: the orb and bar
// follow without a lag), else when that quarter second is up: at most four checks a second through a busy stretch.
function soon() {
  if (state.pending) return;
  state.pending = true;
  var wait = Math.max(0, 250 - (Date.now() - (state.checkedAt || 0)));
  setTimeout(function () {
    requestAnimationFrame(function () {
      state.checkedAt = Date.now();
      check();
    });
  }, wait);
}
if (!state.installed) {
  state.installed = true;
  new MutationObserver(soon).observe(document.documentElement, { subtree: true, childList: true });
  window.addEventListener('resize', soon);
}
check();
})();`
