import { hpTone } from "../../lib/cardStyle.js";

export default function HpPill({ hp, maxHp, showMax = false, small = false, className = "" }) {
  const pct = maxHp ? Math.max(0, Math.min(100, (hp / maxHp) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label="HP"
      aria-valuemin={0}
      aria-valuemax={maxHp}
      aria-valuenow={hp}
      className={`hp-pill ${small ? "hp-pill-sm" : ""} ${className}`}
    >
      <div className={`hp-pill-fill ${hpTone(hp, maxHp)}`} style={{ width: `${pct}%` }} />
      <span className="hp-pill-text">
        {showMax ? `${hp}/${maxHp}` : hp} HP
      </span>
    </div>
  );
}