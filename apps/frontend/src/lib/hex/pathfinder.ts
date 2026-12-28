import { crossing, distance, type HexGrid, type HexTile, walkable } from "./hex-grid";

export class Pathfinder {
  constructor(readonly grid: HexGrid) {}
  // Breadth first by distance. A longer arrival only helps if it saves a climb.
  routes(start: HexTile, budget: number, climbs = Infinity) {
    const routes = new Map<HexTile, HexTile[]>();
    const fewest = new Map([[start, 0]]);
    const queue = [{ tile: start, path: [] as HexTile[], used: 0 }];
    for (const { tile, path, used } of queue) {
      if (path.length >= budget) continue;
      for (const next of this.grid.neighbors(tile)) {
        const edge = crossing(tile, next);
        const count = used + Number(edge === "ladder");
        if (
          !walkable(next) ||
          edge === "wall" ||
          count > climbs ||
          count >= (fewest.get(next) ?? Infinity)
        )
          continue;
        fewest.set(next, count);
        const route = [...path, next];
        routes.set(next, route);
        queue.push({ tile: next, path: route, used: count });
      }
    }
    return routes;
  }
  reachable(start: HexTile, budget: number, climbs = Infinity) {
    return new Map(
      Array.from(this.routes(start, budget, climbs), ([tile, path]) => [tile, path.length]),
    );
  }
  // A* to a tile or to the closest free tile in weapon range.
  // Paths exclude the origin, so their length is the movement cost in hexes.
  path(
    start: HexTile,
    goal: HexTile,
    range = 0,
    legal: (tile: HexTile) => boolean = () => true,
    ladderWeight = 0,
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

      for (const next of this.grid.neighbors(current)) {
        const edge = crossing(current, next);
        const cost = (costs.get(current) ?? 0) + 1 + (edge === "ladder" ? ladderWeight : 0);
        if (edge === "wall" || !walkable(next) || cost >= (costs.get(next) ?? Infinity)) continue;
        costs.set(next, cost);
        previous.set(next, current);
        open.set(next, cost + heuristic(next));
      }
    }
    return null;
  }
}
