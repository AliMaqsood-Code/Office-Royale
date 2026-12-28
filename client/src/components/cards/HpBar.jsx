import { hpTone } from "../../lib/cardStyle.js";

export default function HpBar({ hp, maxHp, showText = true, thin = false, className = "" }) {
  const pct = maxHp ? Math.max(0, Math.min(100, (hp / maxHp) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label="HP"
      aria-valuemin={0}
      aria-valuemax={maxHp}
      aria-valuenow={hp}
      className={`relative overflow-hidden rounded-full border border-black/50 bg-black/55 ${
        thin ? "h-1.5" : "h-4"
      } ${className}`}
    >
      <div
        className={`h-full transition-[width] duration-500 ${hpTone(hp, maxHp)}`}
        style={{ width: `${pct}%` }}
      />
      {showText && !thin && (
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold leading-none text-white [text-shadow:0_1px_2px_#000]">
          {hp}/{maxHp}
        </span>
      )}
    </div>
  );
}