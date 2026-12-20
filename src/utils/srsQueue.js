import { shuffle } from './japanese.js';

/* Spaced repetition for the endless Bash modes.
   Every answered word already has a saved due time (see computeNextSrs in storage.js):
   right answers push it further away (1, 3, then ~x2.5 days...), a miss makes it due now.
   This file only decides the ORDER in which words are shown. */

/* how many other cards to show before a missed card comes back in the same run */
export const MISS_GAP = 3;

/* due words first (longest overdue first), then words never answered, then
   words that are not due yet (soonest first), so the run never runs out */
export function srsOrder(items, getRec, now = Date.now()) {
  const due = [];
  const fresh = [];
  const wait = [];
  for (const it of items) {
    const r = getRec(it);
    if (!r) fresh.push(it);
    else if ((r.due || 0) <= now) due.push([r.due || 0, it]);
    else wait.push([r.due, it]);
  }
  shuffle(due);
  shuffle(fresh);
  shuffle(wait);
  due.sort((a, b) => a[0] - b[0]);
  wait.sort((a, b) => a[0] - b[0]);
  return [...due.map((x) => x[1]), ...fresh, ...wait.map((x) => x[1])];
}

/* avoid showing the same word twice in a row (Vocab Bash has a reading and a meaning
   question for each word) */
export function spreadSameId(list, idOf) {
  for (let i = 1; i < list.length; i++) {
    if (idOf(list[i]) !== idOf(list[i - 1])) continue;
    for (let j = i + 1; j < list.length; j++) {
      if (idOf(list[j]) !== idOf(list[i - 1])) {
        [list[i], list[j]] = [list[j], list[i]];
        break;
      }
    }
  }
  return list;
}

/* put a missed card back a few cards ahead; `from` is the index of the next card */
export function reinsertSoon(queue, from, item, gap = MISS_GAP) {
  for (let i = queue.length - 1; i >= from; i--) {
    if (queue[i] === item) queue.splice(i, 1);
  }
  queue.splice(Math.min(from + gap, queue.length), 0, item);
  return queue;
}

/* numbers for the setup screens */
export function srsCounts(items, getRec, idOf, now = Date.now()) {
  const due = new Set();
  const fresh = new Set();
  for (const it of items) {
    const r = getRec(it);
    if (!r) fresh.add(idOf(it));
    else if ((r.due || 0) <= now) due.add(idOf(it));
  }
  return { due: due.size, fresh: fresh.size };
}
