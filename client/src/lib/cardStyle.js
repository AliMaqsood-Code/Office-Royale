// Card colors by rarity. Common matches the blue in your reference.
export const RARITY = {
  common: { label: "Common", c1: "#2f8fe8", c2: "#1457b5", cd: "#0a2f6b", accent: "#9fd3ff" },
  rare: { label: "Rare", c1: "#9a6bff", c2: "#5a2bc4", cd: "#2e1370", accent: "#d2bdff" },
  epic: { label: "Epic", c1: "#f0529c", c2: "#a3195b", cd: "#561033", accent: "#ffb8d8" },
  legendary: { label: "Legendary", c1: "#f6b21a", c2: "#c2570a", cd: "#6b2a05", accent: "#ffe49a" },
};
export const rarityOf = (template) => RARITY[template?.rarity] ?? RARITY.common;

// CSS variables the .tcard class reads
export const cardVars = (r) => ({ "--c1": r.c1, "--c2": r.c2, "--cd": r.cd });
export const NEUTRAL_VARS = { "--c1": "#3b4768", "--c2": "#1e2742", "--cd": "#0b1020" };

// Full class names are written out so Tailwind can find them (it can't see `text-${x}`).
// max = the value that fills the bar. Raise these when you add stronger cards.
export const STAT_META = {
  hp: { label: "HP", icon: "heart", text: "text-hp", bar: "bg-hp", max: 120 },
  atk: { label: "ATK", icon: "sword", text: "text-atk", bar: "bg-atk", max: 20 },
  def: { label: "DEF", icon: "shield", text: "text-def", bar: "bg-def", max: 12 },
  spd: { label: "SPD", icon: "bolt", text: "text-spd", bar: "bg-spd", max: 18 },
};

export const FORM_ICON = {
  Normal: "star",
  Sleeper: "moon",
  Tank: "shield",
  Support: "plus",
  Berserk: "bolt",
};

export function abilityIcon(ability) {
  const e = ability.effect;
  if (e.type === "damage") return "burst";
  if (e.type === "heal") return "plus";
  if (e.type === "reflect") return "reflect";
  if (e.type === "stat_modifier") return e.amount < 0 ? "arrowDown" : "arrowUp";
  return "star";
}

// Same text always gives the same hue, so both forms of one coworker share a color.
export function hueOf(text) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

export const initials = (name) =>
  name.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase() || "?";

export function hpTone(hp, maxHp) {
  const ratio = maxHp ? hp / maxHp : 0;
  if (ratio > 0.5) return "bg-hp";
  if (ratio > 0.25) return "bg-hpmid";
  return "bg-hplow";
}

// turnsLeft is null for permanent modifiers
export function modifierLabel(m) {
  const sign = m.amount > 0 ? "+" : "";
  const when = m.turnsLeft == null ? "" : ` (${m.turnsLeft})`;
  return `${m.stat.toUpperCase()} ${sign}${m.amount}${when}`;
}

// Makes a div behave like a button (click, keyboard, screen readers) only when enabled.
export function pressable(onClick, enabled) {
  if (!enabled) return {};
  return {
    role: "button",
    tabIndex: 0,
    onClick,
    onKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onClick(e);
      }
    },
  };
}