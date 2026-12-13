// Is this card's synergy partner alive in the viewer's own hand?
// Returns true/false for the viewer's own cards, and undefined when it can't be known
// (other players' hands are private) or the card has no synergy.
export function partnerAlive(catalog, hand, instance) {
  const template = catalog[instance.templateId];
  if (!template?.synergy || !hand) return undefined;

  const mine = hand.cards.some((c) => c.instanceId === instance.instanceId);
  if (!mine) return undefined;

  return hand.cards.some(
    (c) =>
      c.alive &&
      c.instanceId !== instance.instanceId &&
      catalog[c.templateId].characterGroupId === template.synergy.with
  );
}