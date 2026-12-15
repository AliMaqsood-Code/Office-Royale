import { useFx } from "../../fx/fxStore.js";

// The big "K.O.!" flash in the middle of the screen, on a dimmed backdrop so it stands out.
// It ignores clicks, so play continues underneath.
export default function KoSplash() {
  const fx = useFx((s) => s.current);
  if (!fx || (fx.type !== "defeated" && fx.type !== "eliminated")) return null;

  let title = "K.O.!";
  let sub = `${fx.playerName}'s ${fx.cardName} was knocked out`;

  if (fx.type === "defeated" && fx.out) {
    sub = `${fx.playerName}'s ${fx.cardName} fell and ${fx.playerName} is out!`;
  } else if (fx.type === "eliminated") {
    title = fx.reason === "defeated" ? "OUT!" : "FORFEIT!";
    sub = fx.reason === "left" ? `${fx.playerName} left the match` : `${fx.playerName} stopped responding`;
  }

  return (
    <div
      key={fx.id}
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-[45] grid place-items-center p-4"
    >
      <div className="ko-backdrop absolute inset-0" />
      <div className="ko-pop relative text-center">
        <div className="title-wood text-6xl sm:text-8xl">{title}</div>
        <div className="tag-paper mt-3 inline-block px-4 py-1.5 text-sm font-extrabold">{sub}</div>
      </div>
    </div>
  );
}