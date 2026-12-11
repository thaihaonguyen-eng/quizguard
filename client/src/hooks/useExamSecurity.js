import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Enforce browser anti-cheat controls during an active exam:
 * - Tab switching (visibilitychange) & window blur with cooldown
 * - Fullscreen API monitoring (exit_fullscreen after having entered fullscreen)
 * - Blocking right-click (contextmenu) & clipboard shortcuts (copy, cut, paste)
 */
export function useExamSecurity({ enabled, onViolation, cooldownMs = 1500 }) {
  const lastBlurTriggeredRef = useRef(0);
  const wasFullscreenRef = useRef(Boolean(document.fullscreenElement));
  const callbackRef = useRef(onViolation);
  const noticeTimerRef = useRef(null);

  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [blockedNotice, setBlockedNotice] = useState('');

  useEffect(() => {
    callbackRef.current = onViolation;
  }, [onViolation]);

  const showBlockedNotice = useCallback((msg) => {
    setBlockedNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setBlockedNotice(''), 2500);
  }, []);

  const requestFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      setIsFullscreen(Boolean(document.fullscreenElement));
      if (document.fullscreenElement) {
        wasFullscreenRef.current = true;
      }
      return true;
    } catch (_err) {
      return false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    if (document.fullscreenElement) {
      wasFullscreenRef.current = true;
      setIsFullscreen(true);
    }

    const triggerViolationWithCooldown = (type, message) => {
      const now = Date.now();
      if (now - lastBlurTriggeredRef.current < cooldownMs) return;
      lastBlurTriggeredRef.current = now;
      if (typeof callbackRef.current === 'function') {
        callbackRef.current(type, message);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerViolationWithCooldown('tab_switch', 'Sinh viên chuyển sang tab trình duyệt khác');
      }
    };

    const handleWindowBlur = () => {
      triggerViolationWithCooldown(
        document.hidden ? 'tab_switch' : 'window_blur',
        document.hidden
          ? 'Sinh viên chuyển sang tab trình duyệt khác'
          : 'Cửa sổ làm bài bị mất tiêu điểm'
      );
    };

    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) {
        wasFullscreenRef.current = true;
      } else if (wasFullscreenRef.current) {
        wasFullscreenRef.current = false;
        if (typeof callbackRef.current === 'function') {
          callbackRef.current('exit_fullscreen', 'Sinh viên thoát khỏi chế độ toàn màn hình');
        }
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
      showBlockedNotice('Chuột phải đã bị vô hiệu hóa trong khi làm bài thi.');
    };

    const handleClipboard = (e) => {
      e.preventDefault();
      showBlockedNotice('Sao chép / cắt / dán nội dung bị cấm trong phòng thi.');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleClipboard);
    document.addEventListener('cut', handleClipboard);
    document.addEventListener('paste', handleClipboard);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleClipboard);
      document.removeEventListener('cut', handleClipboard);
      document.removeEventListener('paste', handleClipboard);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, [enabled, cooldownMs, showBlockedNotice]);

  return { isFullscreen, requestFullscreen, blockedNotice };
}
