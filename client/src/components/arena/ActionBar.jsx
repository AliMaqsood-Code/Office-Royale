import Icon from "../cards/Icon.jsx";
import { abilityIcon } from "../../lib/cardStyle.js";
import { actions } from "../../socket/socket.js";

function Btn({ icon, label, note, color, disabled, pressed, title, onClick }) {
  return (
    <button
      type="button"
      className="act"
      style={{ "--bc": color }}
      disabled={disabled}
      aria-pressed={pressed ? "true" : "false"}
      title={title}
      onClick={onClick}
    >
      <Icon name={icon} className="h-5 w-5 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="display-font block truncate text-[0.95rem] leading-tight">{label}</span>
        {note && <span className="block text-[10px] font-bold opacity-90">{note}</span>}
      </span>
    </button>
  );
}

// Attack, two abilities and Defend. Moves that need a target either fire straight away
// (only one opponent left) or wait for you to tap an opponent (`pending`).
export default function ActionBar({ me, template, myTurn, targets, pending, setPending, onInspect }) {
  const card = me.active;
  const off = !myTurn;
  const noTargets = targets.length === 0;

  function needsTarget(action) {
    if (targets.length === 1) {
      actions.action({ ...action, target: targets[0].id });
      setPending(null);
      return;
    }
    const same = pending?.type === action.type && pending?.ability === action.ability;
    setPending(same ? null : action);
  }

  function selfAction(action) {
    actions.action(action);
    setPending(null);
  }

  return (
    <div className="w-full max-w-sm space-y-2">
      {pending && myTurn && (
        <div className="tag-paper flex items-center justify-between px-3 py-2 text-sm">
          <span className="display-font text-[#d9480f]">PICK A TARGET</span>
          <button type="button" onClick={() => setPending(null)} className="font-bold underline">
            cancel
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <Btn
          icon="sword"
          label="Attack"
          note="no cooldown"
          color="#e8590c"
          disabled={off || noTargets}
          pressed={pending?.type === "attack"}
          onClick={() => needsTarget({ type: "attack" })}
        />

        {template.activeAbilities.map((ab, i) => {
          const left = card.cooldowns[i] ?? 0;
          const needs = ab.target === "opponent";
          return (
            <Btn
              key={ab.id}
              icon={abilityIcon(ab)}
              label={ab.name}
              note={left > 0 ? `ready in ${left}` : ab.cooldown > 0 ? `cooldown ${ab.cooldown}` : "no cooldown"}
              color="#2f7fe0"
              title={ab.description}
              disabled={off || left > 0 || (needs && noTargets)}
              pressed={pending?.type === "ability" && pending?.ability === i}
              onClick={() =>
                needs
                  ? needsTarget({ type: "ability", ability: i })
                  : selfAction({ type: "ability", ability: i })
              }
            />
          );
        })}

        <Btn
          icon="shield"
          label="Defend"
          note={me.defendCooldown > 0 ? `ready in ${me.defendCooldown}` : "halves damage"}
          color="#2e9e4f"
          disabled={off || me.defendCooldown > 0}
          onClick={() => selfAction({ type: "defend" })}
        />
      </div>

      <div className="on-wood flex items-center justify-between text-xs font-bold">
        <button type="button" onClick={onInspect} className="underline">
          Card details
        </button>
        {!myTurn && <span>Wait for your turn...</span>}
      </div>
    </div>
  );
}