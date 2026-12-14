// The big "K.O.!" flash in the middle of the screen. It ignores clicks, so play continues underneath.
export default function KoSplash({ splash }) {
  if (!splash) return null;

  const name = splash.card ?? "fighter";
  let title = "K.O.!";
  let sub = `${splash.player}'s ${name} was knocked out`;
  if (splash.forfeit) {
    title = "FORFEIT!";
    sub = `${splash.player} left the match`;
  } else if (splash.out) {
    sub = `${splash.player}'s ${name} fell and ${splash.player} is out!`;
  }

  return (
    <div
      key={splash.id}
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-[45] grid place-items-center p-4"
    >
      <div className="ko-pop text-center">
        <div className="title-wood text-6xl sm:text-8xl">{title}</div>
        <div className="tag-paper mt-3 inline-block px-4 py-1.5 text-sm font-extrabold">{sub}</div>
      </div>
    </div>
  );
}