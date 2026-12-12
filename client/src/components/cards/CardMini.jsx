import Portrait from "./Portrait.jsx";
import HpBar from "./HpBar.jsx";
import { rarityOf, cardVars, pressable } from "../../lib/cardStyle.js";

// A small card for the bench strip. Click to switch to it.
export default function CardMini({ template, instance, active = false, disabled = false, onClick }) {
  const defeated = !instance.alive;
  const interactive = Boolean(onClick) && !disabled && !defeated && !active;

  return (
    <div
      {...pressable(onClick, interactive)}
      title={`${template.name} ${instance.hp}/${instance.maxHp}`}
      style={{ ...cardVars(rarityOf(template)), "--ring": active ? "var(--color-accent)" : "transparent" }}
      className={`tcard flex aspect-[5/7] w-[4.5rem] shrink-0 flex-col ${
        defeated ? "opacity-60 grayscale" : ""
      } ${interactive ? "tcard-hover" : ""}`}
    >
      <div className="art-window mt-1.5 min-h-0 flex-1 [--chamfer:8px]">
        <Portrait template={template} />
        <div className="absolute inset-x-1 bottom-1">
          <HpBar hp={instance.hp} maxHp={instance.maxHp} thin />
        </div>
        {defeated && (
          <div className="absolute inset-0 grid place-items-center bg-black/40 text-2xl font-black text-hplow">
            X
          </div>
        )}
      </div>
      <div className="truncate px-1 py-0.5 text-center text-[10px] font-bold">{template.name}</div>
    </div>
  );
}