import { useEffect, useState } from "react";
import { useGame } from "../../store/gameStore.js";
import { actions } from "../../socket/socket.js";
import { partnerAlive } from "../../lib/synergy.js";
import HudBar from "../../components/arena/HudBar.jsx";
import CountdownBar from "../../components/arena/CountdownBar.jsx";
import TurnBanner from "../../components/arena/TurnBanner.jsx";
import LogPanel from "../../components/arena/LogPanel.jsx";
import ActionBar from "../../components/arena/ActionBar.jsx";
import CardField from "../../components/cards/CardField.jsx";
import CardCompact from "../../components/cards/CardCompact.jsx";
import CardSelected from "../../components/cards/CardSelected.jsx";
import CardDetail from "../../components/cards/CardDetail.jsx";

// An opponent's active card, plus a small "i" button to inspect it.
function Fighter({ player, catalog, cardsTotal, isTurn, targetable, onTarget, onInspect }) {
  const active = player.active;
  const template = active ? catalog[active.templateId] : null;

  return (
    <div className="relative w-[calc(50%-0.5rem)] sm:w-52">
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
    </div>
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
  const targets = others.filter((p) => p.alive && p.active?.alive);
  const cardsTotal = room?.settings.handSize ?? 0;

  const myTurn = Boolean(
    isPlayer && match.phase === "turn" && match.currentPlayerId === myId && me?.alive && me?.active?.alive
  );
  const needReplacement = isPlayer && match.phase === "replacement" && match.waitingReplacement.includes(myId);
  const benchLive = myTurn || needReplacement;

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
  const finished = match.phase === "finished";

  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-4 pb-6">
      <HudBar />

      <div className="space-y-2 px-3">
        <TurnBanner match={match} myId={myId} />
        <CountdownBar match={match} />
      </div>

      {/* opponents (or everyone, when spectating) */}
      <section className="flex flex-wrap justify-center gap-4 px-3">
        {others.map((p) => (
          <Fighter
            key={p.id}
            player={p}
            catalog={catalog}
            cardsTotal={cardsTotal}
            isTurn={match.phase === "turn" && match.currentPlayerId === p.id}
            targetable={Boolean(pending) && p.alive && Boolean(p.active?.alive)}
            onTarget={() => chooseTarget(p)}
            onInspect={() => p.active && setDetailId(p.active.instanceId)}
          />
        ))}
      </section>

      {/* me: my active card and my moves */}
      {me && (
        <section className="mx-auto flex w-full max-w-md flex-col items-center gap-3 px-3">
          {me.active && (
            <CardSelected
              template={catalog[me.active.templateId]}
              instance={me.active}
              defending={me.defending}
              isTurn={match.phase === "turn" && match.currentPlayerId === myId}
              onInspect={() => setDetailId(me.active.instanceId)}
            />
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
            !me.alive && (
              <p className="max-w-xs text-sm text-dim">You were knocked out. Stay and watch how it ends.</p>
            )
          )}
        </section>
      )}

      {/* my bench: tap to switch (uses your turn) or to send in a replacement */}
      {isPlayer && hand && !finished && (
        <section className="px-3">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="font-display text-[10px] text-white/70">YOUR HAND</h2>
            <span className="text-[11px] text-dim">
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
        <div className="hud mx-3 p-4 text-center">
          <div className="neon font-display text-xl sm:text-3xl">
            {!result ? "..." : result.winner === "draw" ? "DRAW!" : `${result.winnerName} WINS!`}
          </div>
          <button
            type="button"
            onClick={() => actions.leaveRoom()}
            className="abtn mx-auto mt-4 w-auto justify-center"
          >
            <span className="font-display text-[11px]">BACK TO HOME</span>
          </button>
        </div>
      )}

      <div className="px-3">
        <LogPanel log={match.log} />
      </div>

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