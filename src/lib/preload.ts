const preloadedUrls = new Set<string>();

/**
 * Warms the browser's image cache for a URL without rendering anything.
 * Safe to call multiple times — de-duplicated per URL.
 */
export function preloadImage(url: string): void {
  if (preloadedUrls.has(url)) return;
  preloadedUrls.add(url);
  const img = new Image();
  img.src = url;
}

/**
 * Hints the browser to fetch a resource at low priority when idle, so it's
 * already cached by the time it's actually needed (e.g. a video that only
 * plays on a rare in-game event).
 */
export function prefetchResource(url: string, as: 'video' | 'image' | 'audio' | 'fetch' = 'fetch'): void {
  if (preloadedUrls.has(url)) return;
  preloadedUrls.add(url);
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.as = as;
  link.href = url;
  document.head.appendChild(link);
}

/**
 * Runs a callback once the browser is idle (falls back to a short timeout
 * on browsers without requestIdleCallback, e.g. Safari), so warm-up work
 * never competes with the initial render.
 */
export function runWhenIdle(callback: () => void): void {
  if (typeof window === 'undefined') return;
  if ('requestIdleCallback' in window) {
    (window as unknown as { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(callback);
  } else {
    setTimeout(callback, 300);
  }
}
