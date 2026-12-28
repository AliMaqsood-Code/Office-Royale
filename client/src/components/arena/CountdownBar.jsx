import { useCountdown } from "../../lib/useCountdown.js";

// Turns red and blinks when under 25%. Pass onPaper when it sits on a paper panel.
export default function CountdownBar({ match, onPaper = false }) {
  const left = useCountdown(match.timeLeftMs, match);
  if (left == null || !match.timeTotalMs) return <div className="h-6" />;

  const pct = Math.max(0, Math.min(100, (left / match.timeTotalMs) * 100));
  const low = pct < 25;
  const tone = low ? "text-[#ff6b6b]" : onPaper ? "text-[#4a2f14]" : "on-wood";

  return (
    <div className="flex items-center gap-2" role="timer" aria-label="Time left">
      <div className="time-track flex-1">
        <div className={`time-fill ${low ? "time-low" : ""}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`display-font w-8 text-right text-lg tabular-nums ${tone}`}>
        {Math.ceil(left / 1000)}
      </span>
    </div>
  );
}