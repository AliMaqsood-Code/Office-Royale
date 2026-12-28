// Effective stat = base + always-on passive/weakness + conditional ones
// + synergy + temporary buffs. Conditional effects are computed on the fly,
// so they switch on and off by themselves as HP and hands change.

function templateMod(template, part, instance, stat) {
  const p = template[part];
  const e = p.effect;
  if (e.type !== "stat_modifier" || e.stat !== stat) return 0;

  if (p.trigger === "always") return e.amount;
  if (p.trigger === "hp_below_half" && instance.hp * 2 < instance.maxHp) return e.amount;
  return 0;
}

// Synergy: a bonus while a card from the named group is alive in the owner's hand
// (active or on the bench). The card itself doesn't count as its own partner.
function synergyMod(match, template, instance, stat) {
  const s = template.synergy;
  if (!s || match.rules.synergyEnabled === false) return 0;
  if (s.effect.type !== "stat_modifier" || s.effect.stat !== stat) return 0;

  const owner = Object.values(match.state.players).find((p) => p.hand.includes(instance));
  if (!owner) return 0;

  const partnerAlive = owner.hand.some(
    (c) =>
      c.alive &&
      c.instanceId !== instance.instanceId &&
      match.templates[c.templateId].characterGroupId === s.with
  );
  return partnerAlive ? s.effect.amount : 0;
}

export function getStat(match, instance, stat) {
  const t = match.templates[instance.templateId];
  let value = t.stats[stat];

  value += templateMod(t, "passive", instance, stat);
  value += templateMod(t, "weakness", instance, stat);
  value += synergyMod(match, t, instance, stat);

  for (const m of instance.modifiers) {
    if (m.stat === stat) value += m.amount;
  }

  return Math.max(0, value);
}