import { useEffect, useMemo, useState } from "react";

// Milliseconds left until the server's deadline, ticking every 100ms.
// The server sends "time left" (not a clock time) with every state update, so
// players' clocks can't disagree. `resetKey` re-anchors the countdown to each update.
export function useCountdown(timeLeftMs, resetKey) {
  const deadline = useMemo(
    () => (timeLeftMs == null ? null : Date.now() + timeLeftMs),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timeLeftMs, resetKey]
  );
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (deadline == null) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [deadline]);

  if (deadline == null) return null;
  return Math.max(0, deadline - now);
}