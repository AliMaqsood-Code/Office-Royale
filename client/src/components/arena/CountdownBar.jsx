import { useCountdown } from "../../lib/useCountdown.js";

// Segmented arcade-style timer. Turns red and blinks when under 25%.
export default function CountdownBar({ match }) {
  const left = useCountdown(match.timeLeftMs, match);
  if (left == null || !match.timeTotalMs) return <div className="h-5" />;

  const pct = Math.max(0, Math.min(100, (left / match.timeTotalMs) * 100));
  const low = pct < 25;

  return (
    <div className="flex items-center gap-2" role="timer" aria-label="Time left">
      <div className="seg-bar flex-1">
        <div className={`seg-fill ${low ? "seg-low" : ""}`} style={{ width: `${pct}%` }} />
      </div>
      <span
        className={`w-9 text-right font-display text-xs tabular-nums ${low ? "text-hplow" : "neon"}`}
      >
        {Math.ceil(left / 1000)}
      </span>
    </div>
  );
}