import { create } from "zustand";

// How long each kind of event stays on screen, in milliseconds.
const DURATION = {
  action: 600,
  damage: 750,
  heal: 750,
  buff: 700,
  defend: 650,
  switch: 600,
  defeated: 1500,
  eliminated: 1500,
  timeout: 600,
};

export const useFx = create(() => ({ current: null, queue: [] }));

let timer = null;
let nextId = 1;

function playNext() {
  const { queue } = useFx.getState();
  if (queue.length === 0) {
    timer = null;
    useFx.setState({ current: null });
    return;
  }
  const [current, ...rest] = queue;
  useFx.setState({ current, queue: rest });

  // a long backlog (for example a run of automatic turns) plays at double speed
  const base = DURATION[current.type] ?? 600;
  timer = setTimeout(playNext, rest.length > 8 ? base * 0.5 : base);
}

export function pushEvents(events) {
  const tagged = events.map((e) => ({ ...e, id: nextId++ }));
  useFx.setState((s) => ({ queue: [...s.queue, ...tagged] }));
  if (!timer) playNext();
}

export function clearFx() {
  clearTimeout(timer);
  timer = null;
  useFx.setState({ current: null, queue: [] });
}