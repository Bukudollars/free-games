import { distance, type HexGrid, type HexTile, walkable } from "./hex-grid";

export class Pathfinder {
  constructor(readonly grid: HexGrid) {}
  // One bounded flood fill for the entire move overlay.
  reachable(start: HexTile, budget: number) {
    const costs = new Map([[start, 0]]);
    for (const [tile, cost] of costs) {
      if (cost >= budget) continue;
      for (const next of this.grid.neighbors(tile)) {
        if (walkable(next) && !costs.has(next)) costs.set(next, cost + 1);
      }
    }
    costs.delete(start);
    return costs;
  }
  // A* to a tile or to the closest free tile in weapon range.
  // Paths exclude the origin, so their length is the movement cost in hexes.
  path(
    start: HexTile,
    goal: HexTile,
    range = 0,
    legal: (tile: HexTile) => boolean = () => true,
  ): HexTile[] | null {
    const heuristic = (tile: HexTile) => Math.max(0, distance(tile, goal) - range);
    const open = new Map([[start, heuristic(start)]]);
    const costs = new Map([[start, 0]]);
    const previous = new Map<HexTile, HexTile>();
    while (open.size) {
      let current = start,
        best = Infinity;
      for (const [tile, score] of open)
        if (score < best) {
          best = score;
          current = tile;
        }
      open.delete(current);
      if (distance(current, goal) <= range && legal(current)) {
        const path: HexTile[] = [];
        while (current !== start) {
          path.push(current);
          const parent = previous.get(current);
          if (!parent) return null;
          current = parent;
        }
        return path.reverse();
      }
      const cost = (costs.get(current) ?? 0) + 1;
      for (const next of this.grid.neighbors(current)) {
        if (!walkable(next) || cost >= (costs.get(next) ?? Infinity)) continue;
        costs.set(next, cost);
        previous.set(next, current);
        open.set(next, cost + heuristic(next));
      }
    }
    return null;
  }
}
