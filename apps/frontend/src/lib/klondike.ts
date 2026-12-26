export type DrawCount = 1 | 2 | 3;
export type Board = { visibleWaste: number; piles: number[][]; hidden: number[] };
export const stock = 7,
  waste = 8,
  foundation = 9;
export const suit = (card: number) => Math.floor(card / 13);
export const rank = (card: number) => (card % 13) + 1;
export const symbols = "♠♥♣♦";
export const label = (card: number) =>
  "A 2 3 4 5 6 7 8 9 10 J Q K".split(" ")[card % 13] + symbols[suit(card)];
export function deal(): Board {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const piles = Array.from({ length: 13 }, (_, i) => (i < stock ? deck.splice(0, i + 1) : []));
  piles[stock] = deck;
  return { visibleWaste: 0, piles, hidden: [0, 1, 2, 3, 4, 5, 6] };
}
export function draw(board: Board, count: DrawCount = 1) {
  const next = structuredClone(board);
  const piles = next.piles;
  const packet = piles[stock].splice(-count).reverse();
  next.visibleWaste = packet.length;
  if (packet.length) piles[waste].push(...packet);
  else piles[stock] = piles[waste].splice(0).reverse();
  return next;
}
export function move(board: Board, from: number, index: number, to: number) {
  const { piles, hidden } = board;
  const card = piles[from][index],
    top = piles[to].at(-1);
  if (
    from === to ||
    from === stock ||
    card === undefined ||
    index < (hidden[from] ?? piles[from].length - 1)
  )
    return;
  if (to >= foundation) {
    if (
      to !== foundation + suit(card) ||
      index !== piles[from].length - 1 ||
      rank(card) !== piles[to].length + 1
    )
      return;
  } else if (
    to >= stock ||
    (top === undefined
      ? rank(card) !== 13
      : suit(card) % 2 === suit(top) % 2 || rank(card) + 1 !== rank(top))
  )
    return;
  const next = structuredClone(board);
  next.piles[to].push(...next.piles[from].splice(index));
  if (from === waste) next.visibleWaste = index ? Math.max(1, board.visibleWaste - 1) : 0;
  if (from < stock) next.hidden[from] = Math.min(hidden[from], Math.max(0, index - 1));
  return next;
}
export const won = (board: Board) => board.piles.slice(foundation).every((p) => p.length === 13);
