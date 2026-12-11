// Effective stat = base + always-on passive/weakness + conditional ones + temporary buffs.
// Conditional effects (like "below half HP") are computed on the fly,
// so they switch on and off automatically as HP changes.

function templateMod(template, part, instance, stat) {
  const p = template[part];
  const e = p.effect;
  if (e.type !== "stat_modifier" || e.stat !== stat) return 0;

  if (p.trigger === "always") return e.amount;
  if (p.trigger === "hp_below_half" && instance.hp * 2 < instance.maxHp) return e.amount;
  return 0;
}

export function getStat(templates, instance, stat) {
  const t = templates[instance.templateId];
  let value = t.stats[stat];

  value += templateMod(t, "passive", instance, stat);
  value += templateMod(t, "weakness", instance, stat);

  for (const m of instance.modifiers) {
    if (m.stat === stat) value += m.amount;
  }

  return Math.max(0, value);
}