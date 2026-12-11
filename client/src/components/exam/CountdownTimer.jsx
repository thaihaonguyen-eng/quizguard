import { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { formatCountdown } from '../../utils/formatTime';

export default function CountdownTimer({ expiresAt, serverTime, onExpire }) {
  const onExpireRef = useRef(onExpire);
  const expiredFiredRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const computeRemaining = () => {
    if (!expiresAt) return 0;
    const serverOffsetMs = serverTime ? new Date(serverTime).getTime() - Date.now() : 0;
    const syncedNow = Date.now() + serverOffsetMs;
    return Math.max(0, Math.floor((new Date(expiresAt).getTime() - syncedNow) / 1000));
  };

  const [remainingSeconds, setRemainingSeconds] = useState(computeRemaining);

  useEffect(() => {
    expiredFiredRef.current = false;
    const serverOffsetMs = serverTime ? new Date(serverTime).getTime() - Date.now() : 0;
    const targetMs = new Date(expiresAt).getTime();

    const tick = () => {
      const syncedNow = Date.now() + serverOffsetMs;
      const secs = Math.max(0, Math.floor((targetMs - syncedNow) / 1000));
      setRemainingSeconds(secs);

      if (secs <= 0 && !expiredFiredRef.current) {
        expiredFiredRef.current = true;
        if (typeof onExpireRef.current === 'function') {
          onExpireRef.current();
        }
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiresAt, serverTime]);

  let badgeClass = 'bg-indigo-50 text-indigo-700 border-indigo-200';
  if (remainingSeconds <= 60) {
    badgeClass = 'bg-rose-50 text-rose-700 border-rose-300 animate-pulse';
  } else if (remainingSeconds <= 300) {
    badgeClass = 'bg-amber-50 text-amber-700 border-amber-300';
  }

  return (
    <div
      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border font-mono text-base font-bold ${badgeClass}`}
    >
      <Clock className="w-4 h-4" />
      <span>{formatCountdown(remainingSeconds)}</span>
    </div>
  );
}
