import { useEffect, useState } from "react";
import { useGame } from "../../store/gameStore.js";
import { actions } from "../../socket/socket.js";
import { partnerAlive } from "../../lib/synergy.js";
import FxTarget from "../../fx/FxTarget.jsx";
import HudBar from "../../components/arena/HudBar.jsx";
import CountdownBar from "../../components/arena/CountdownBar.jsx";
import TurnBanner from "../../components/arena/TurnBanner.jsx";
import LogPanel from "../../components/arena/LogPanel.jsx";
import ActionBar from "../../components/arena/ActionBar.jsx";
import ReplacePrompt from "../../components/arena/ReplacePrompt.jsx";
import ResultPanel from "../../components/arena/ResultPanel.jsx";
import KoSplash from "../../components/arena/KoSplash.jsx";
import CardField from "../../components/cards/CardField.jsx";
import CardCompact from "../../components/cards/CardCompact.jsx";
import CardSelected from "../../components/cards/CardSelected.jsx";
import CardDetail from "../../components/cards/CardDetail.jsx";

// Where each opponent sits at the table on wide screens (a 3 column, 2 row grid with the
// VS badge in the middle of row 2). On phones everyone just flows two per row.
const SEATS = {
  1: ["sm:col-start-2 sm:row-start-1"],
  2: ["sm:col-start-1 sm:row-start-1", "sm:col-start-3 sm:row-start-1"],
  3: ["sm:col-start-1 sm:row-start-2", "sm:col-start-2 sm:row-start-1", "sm:col-start-3 sm:row-start-2"],
  4: [
    "sm:col-start-1 sm:row-start-1",
    "sm:col-start-3 sm:row-start-1",
    "sm:col-start-1 sm:row-start-2",
    "sm:col-start-3 sm:row-start-2",
  ],
  5: [
    "sm:col-start-1 sm:row-start-1",
    "sm:col-start-2 sm:row-start-1",
    "sm:col-start-3 sm:row-start-1",
    "sm:col-start-1 sm:row-start-2",
    "sm:col-start-3 sm:row-start-2",
  ],
};

// An opponent's active card, plus a small "i" button to inspect it.
function Fighter({ seat, player, catalog, cardsTotal, isTurn, targetable, onTarget, onInspect }) {
  const active = player.active;
  const template = active ? catalog[active.templateId] : null;

  return (
    <FxTarget playerId={player.id} className={`w-full max-w-[13.5rem] ${seat}`}>
      <CardField
        template={template}
        instance={active}
        owner={{
          name: player.name,
          alive: player.alive,
          afk: player.afk,
          defending: player.defending,
          cardsLeft: player.cardsLeft,
          status: "...",
        }}
        cardsTotal={cardsTotal}
        isTurn={isTurn}
        targetable={targetable}
        onClick={onTarget}
      />
      {active && player.alive && (
        <button
          type="button"
          aria-label={`${player.name} card details`}
          onClick={onInspect}
          className="cd-i cd-i-br"
        >
          i
        </button>
      )}
    </FxTarget>
  );
}

export default function Battle() {
  const match = useGame((s) => s.match);
  const hand = useGame((s) => s.hand);
  const catalog = useGame((s) => s.catalog);
  const role = useGame((s) => s.role);
  const myId = useGame((s) => s.myId);
  const room = useGame((s) => s.room);
  const result = useGame((s) => s.result);

  const [pending, setPending] = useState(null); // an action waiting for a target
  const [detailId, setDetailId] = useState(null); // instanceId being inspected

  // A half-picked action only makes sense during the turn it was picked in.
  useEffect(() => {
    setPending(null);
  }, [match.phase, match.round, match.currentPlayerId]);

  const isPlayer = role === "player";
  const me = isPlayer ? match.players.find((p) => p.id === myId) : null;
  const others = match.players.filter((p) => p.id !== myId); // spectators see everyone
  const seats = SEATS[others.length] ?? [];
  const targets = others.filter((p) => p.alive && p.active?.alive);
  const cardsTotal = room?.settings.handSize ?? 0;

  const myTurn = Boolean(
    isPlayer && match.phase === "turn" && match.currentPlayerId === myId && me?.alive && me?.active?.alive
  );
  const needReplacement = isPlayer && match.phase === "replacement" && match.waitingReplacement.includes(myId);
  const benchLive = myTurn || needReplacement;
  const finished = match.phase === "finished";

  function chooseTarget(p) {
    if (!pending) return;
    actions.action({ ...pending, target: p.id });
    setPending(null);
  }

  function onBench(card) {
    if (needReplacement) actions.replaceCharacter(card.instanceId);
    else if (myTurn) actions.action({ type: "switch", instanceId: card.instanceId });
  }

  const allCards = [...match.players.map((p) => p.active).filter(Boolean), ...(hand?.cards ?? [])];
  const detail = detailId ? allCards.find((c) => c.instanceId === detailId) : null;

  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-3 pb-6">
      <HudBar />

      <div className="space-y-2 px-3">
        <TurnBanner match={match} myId={myId} />
        <CountdownBar match={match} />
      </div>

      {/* the table: opponents seated around it (or everyone, when spectating) */}
      <section className="px-2">
        <div className="table-top p-3 sm:p-5">
          <div className="grid grid-cols-2 items-center justify-items-center gap-3 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-5">
            {others.map((p, i) => (
              <Fighter
                key={p.id}
                seat={seats[i] ?? ""}
                player={p}
                catalog={catalog}
                cardsTotal={cardsTotal}
                isTurn={match.phase === "turn" && match.currentPlayerId === p.id}
                targetable={Boolean(pending) && p.alive && Boolean(p.active?.alive)}
                onTarget={() => chooseTarget(p)}
                onInspect={() => p.active && setDetailId(p.active.instanceId)}
              />
            ))}
            <div className="col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-2">
              <div className="vs-badge">VS</div>
            </div>
          </div>
        </div>
      </section>

      {/* me: my active card and my moves */}
      {me && (
        <section className="mx-auto flex w-full max-w-5xl flex-col items-center gap-3 px-3 lg:flex-row lg:items-start lg:justify-center">
          {me.active && (
            <FxTarget playerId={myId} className="w-full max-w-lg">
              <CardSelected
                template={catalog[me.active.templateId]}
                instance={me.active}
                defending={me.defending}
                isTurn={match.phase === "turn" && match.currentPlayerId === myId}
                onInspect={() => setDetailId(me.active.instanceId)}
              />
            </FxTarget>
          )}
          {me.alive && me.active && !finished ? (
            <ActionBar
              me={me}
              template={catalog[me.active.templateId]}
              myTurn={myTurn}
              targets={targets}
              pending={pending}
              setPending={setPending}
              onInspect={() => setDetailId(me.active.instanceId)}
            />
          ) : (
            !me.alive &&
            !finished && (
              <p className="on-wood max-w-xs text-sm font-bold">
                You were knocked out. Stay and watch how it ends.
              </p>
            )
          )}
        </section>
      )}

      {/* my hand: tap to switch (uses your turn) or to send in a replacement */}
      {isPlayer && hand && !finished && (
        <section className="px-3">
          <div className="mb-1 flex items-baseline justify-between">
            <h2 className="display-font on-wood text-sm tracking-wide">YOUR HAND</h2>
            <span className="on-wood text-[11px] font-bold">
              {needReplacement
                ? "Tap a fighter to send in"
                : myTurn
                  ? "Tap to switch (uses your turn)"
                  : ""}
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto px-1 pb-3 pt-3 sm:flex-wrap sm:overflow-visible">
            {hand.cards.map((c) => (
              <CardCompact
                key={c.instanceId}
                size="sm"
                template={catalog[c.templateId]}
                instance={c}
                active={c.instanceId === hand.activeId}
                disabled={!benchLive}
                onClick={() => onBench(c)}
              />
            ))}
          </div>
        </section>
      )}

      {finished && (
        <div className="px-3">
          <ResultPanel match={match} result={result} />
        </div>
      )}

      <div className="px-3">
        <LogPanel log={match.log} />
      </div>

      {needReplacement && !finished && hand && (
        <ReplacePrompt
          match={match}
          hand={hand}
          catalog={catalog}
          onPick={(c) => actions.replaceCharacter(c.instanceId)}
          onInspect={(c) => setDetailId(c.instanceId)}
        />
      )}

      <KoSplash />

      {detail && (
        <CardDetail
          template={catalog[detail.templateId]}
          instance={detail}
          partnerAlive={partnerAlive(catalog, hand, detail)}
          onClose={() => setDetailId(null)}
        />
      )}
    </div>
  );
}