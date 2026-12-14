import { useEffect, useRef, useState } from "react";

// Spots knockouts by comparing each match update with the previous one: a player whose
// "cards left" went down lost a fighter. (Server events will replace this later, but it
// already covers every case, including automatic replacements.)
export function useKoSplash(match, catalog) {
  const prev = useRef(null);
  const [queue, setQueue] = useState([]);

  useEffect(() => {
    const before = prev.current;
    prev.current = match;
    if (!before || before === match) return;

    const found = [];
    for (const p of match.players) {
      const b = before.players.find((x) => x.id === p.id);
      if (!b || p.cardsLeft >= b.cardsLeft) continue;
      found.push({
        id: `${match.round}:${p.id}:${p.cardsLeft}`,
        player: p.name,
        card: b.active ? catalog?.[b.active.templateId]?.name : null,
        out: !p.alive,
        forfeit: b.cardsLeft - p.cardsLeft > 1, // lost several at once: they left the match
      });
    }
    if (found.length) setQueue((q) => [...q, ...found]);
  }, [match, catalog]);

  // each splash is shown for 1.6 seconds, one after another
  const current = queue[0] ?? null;
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setQueue((q) => q.slice(1)), 1600);
    return () => clearTimeout(timer);
  }, [current]);

  return current;
}