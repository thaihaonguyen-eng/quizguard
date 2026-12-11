import { useEffect, useRef } from 'react';

/**
 * Monitor browser tab switching and window blur events with cooldown to avoid double counting.
 */
export function useTabMonitor({ enabled, onViolation, cooldownMs = 1500 }) {
  const lastTriggeredRef = useRef(0);
  const callbackRef = useRef(onViolation);

  useEffect(() => {
    callbackRef.current = onViolation;
  }, [onViolation]);

  useEffect(() => {
    if (!enabled) return undefined;

    const triggerWithCooldown = (type) => {
      const now = Date.now();
      if (now - lastTriggeredRef.current < cooldownMs) {
        return;
      }
      lastTriggeredRef.current = now;
      if (typeof callbackRef.current === 'function') {
        callbackRef.current(type);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerWithCooldown('tab_switch');
      }
    };

    const handleWindowBlur = () => {
      // If document is hidden, visibilitychange already handles it as tab_switch
      triggerWithCooldown(document.hidden ? 'tab_switch' : 'window_blur');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [enabled, cooldownMs]);
}
