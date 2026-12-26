import { expect, it } from "vitest";
import { deal, draw, move, won } from "../src/lib/klondike";

it("deals each card once and recycles stock in order", () => {
  const initial = deal();
  expect(new Set(initial.piles.flat()).size).toBe(52);
  expect(initial.piles.map((p) => p.length)).toEqual([1, 2, 3, 4, 5, 6, 7, 24, 0, 0, 0, 0, 0]);
  let board = initial;
  for (let i = 0; i < 24; i++) board = draw(board);
  expect(board.piles[8]).toHaveLength(24);
  expect(draw(board)).toEqual(initial);
});
it("moves exposed alternating runs, flips the next card and preserves undo state", () => {
  const board = deal();
  board.piles[1] = [7, 17, 3];
  board.piles[0] = [5];
  expect(move(board, 1, 0, 0)).toBeUndefined();
  const next = move(board, 1, 1, 0);
  expect(next?.piles[0]).toEqual([5, 17, 3]);
  expect(next?.hidden[1]).toBe(0);
  expect(board.hidden[1]).toBe(1);
  board.piles[0] = [18];
  expect(move(board, 1, 1, 0)).toBeUndefined();
  board.piles[0] = [];
  expect(move(board, 1, 1, 0)).toBeUndefined();
  board.piles[8] = [12];
  expect(move(board, 8, 0, 0)?.piles[0]).toEqual([12]);
});
it("requires matching suits and sequential ranks to complete the game", () => {
  const board = deal();
  board.piles = board.piles.map((_, i) =>
    i < 9 ? [] : Array.from({ length: 13 }, (_, j) => (i - 9) * 13 + j),
  );
  board.piles[12].pop();
  board.piles[8] = [51];
  expect(won(board)).toBe(false);
  expect(move(board, 8, 0, 9)).toBeUndefined();
  const result = move(board, 8, 0, 12);
  expect(result && won(result)).toBe(true);
  board.piles[12].pop();
  expect(move(board, 8, 0, 12)).toBeUndefined();
});
