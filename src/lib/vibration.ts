// Vibration Helper Utility utilizing Navigator.vibrate API

const VIBRATION_STORAGE_KEY = 'bk_vibration_enabled';

export function isVibrationEnabled(): boolean {
  try {
    const saved = localStorage.getItem(VIBRATION_STORAGE_KEY);
    return saved !== null ? JSON.parse(saved) : true;
  } catch {
    return true;
  }
}

export function setVibrationEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(VIBRATION_STORAGE_KEY, JSON.stringify(enabled));
  } catch (e) {
    console.error('Failed to save vibration setting', e);
  }
}

export const VIBRATION_PATTERNS = {
  YOUR_TURN: [120, 80, 120], // Short double buzz
  EXPLODING_KITTEN: [300, 100, 300, 100, 500] // Heavy alert vibration
};

export function triggerVibration(pattern: number | number[]): void {
  if (!isVibrationEnabled()) return;

  if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch (e) {
      // Ignore vibration errors on unsupported hardware
    }
  }
}
