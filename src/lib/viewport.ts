/**
 * Mobile browsers grow and shrink the visible area as their toolbars slide in
 * and out, and `100vh` deliberately ignores that: it always reports the tall,
 * toolbar-hidden height. That is why the bottom of a full-height layout ends
 * up hidden behind the address bar or the gesture pill.
 *
 * Browsers that understand dynamic viewport units (`dvh`) already report the
 * live height, so CSS handles them on its own — see --app-height in index.css.
 * This module is the fallback for everything older: iOS Safari < 15.4,
 * Chrome < 108, Firefox < 101, Samsung Internet < 21, and the assorted in-app
 * webviews (Instagram, Facebook, WhatsApp) that lag behind their engines.
 * There we measure the viewport ourselves and publish it as --app-height.
 */

const HEIGHT_VAR = '--app-height';

function supportsDynamicViewportUnits(): boolean {
  return (
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('height', '100dvh')
  );
}

/**
 * Publishes the real visible height as --app-height when the browser cannot do
 * it natively. Returns a teardown function.
 */
export function installViewportHeightFallback(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  // Nothing to do: `100dvh` in the stylesheet is already accurate and updates
  // more smoothly than any resize-driven measurement could.
  if (supportsDynamicViewportUnits()) {
    return () => {};
  }

  const root = document.documentElement;
  let frame = 0;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;

  const apply = () => {
    frame = 0;
    // innerHeight is the layout viewport minus the browser chrome, which is
    // exactly what `dvh` would report. visualViewport only stands in when
    // innerHeight is unavailable, because it also shrinks for the on-screen
    // keyboard — which should not resize the whole app shell.
    const height = window.innerHeight || window.visualViewport?.height || 0;
    if (height > 0) {
      root.style.setProperty(HEIGHT_VAR, `${height}px`);
    }
  };

  const schedule = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(apply);
  };

  // iOS reports stale dimensions for a moment after a rotation, so measure
  // again once the new orientation has settled.
  const scheduleAfterSettle = () => {
    schedule();
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(schedule, 350);
  };

  apply();

  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', scheduleAfterSettle);
  window.addEventListener('pageshow', schedule);
  window.visualViewport?.addEventListener('resize', schedule);

  return () => {
    if (frame) window.cancelAnimationFrame(frame);
    if (settleTimer) clearTimeout(settleTimer);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('orientationchange', scheduleAfterSettle);
    window.removeEventListener('pageshow', schedule);
    window.visualViewport?.removeEventListener('resize', schedule);
  };
}
