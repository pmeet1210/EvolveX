// frontend/src/hooks/useHaptics.js
// Thin wrapper over navigator.vibrate — no-ops silently on desktop/unsupported
// browsers, gives real tactile feedback on mobile Chrome/Android/etc.
export function haptic(pattern = 12) {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  } catch (_) {
    /* no-op */
  }
}

export const HAPTIC = {
  tap: 10,
  success: [14, 40, 22],
  complete: [16, 30, 16, 30, 40],
};
