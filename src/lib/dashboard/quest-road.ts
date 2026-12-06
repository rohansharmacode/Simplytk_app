import { KINGDOMS, kingdomIndexFor, kingdomsUnlocked, type Kingdom } from './kingdoms';

/**
 * The quest road as a list, as simplytk.com/progress draws it as a map: the eight
 * universities in road order, each reached, current or still ahead, with the points it takes.
 */
export type RoadStop = {
  kingdom: Kingdom;
  state: 'reached' | 'current' | 'ahead';
  /** Shown points still needed to reach it; 0 once reached. */
  toGo: number;
};

export function questRoad(points: number): RoadStop[] {
  const here = kingdomIndexFor(points);
  const total = Number.isFinite(points) ? Math.max(0, Math.floor(points)) : 0;
  return KINGDOMS.map((kingdom, index) => ({
    kingdom,
    state: index < here ? 'reached' : index === here ? 'current' : 'ahead',
    toGo: index <= here ? 0 : kingdom.min - total,
  }));
}

/**
 * The universities reached since the road was last opened on this phone, for the unlock
 * moment. Nothing on a first visit (`seen` null), so an old account isn't shown its whole road.
 */
export function unlockedSince(seen: number | null, points: number): Kingdom[] {
  return seen == null ? [] : kingdomsUnlocked(seen, points);
}

/** The stored "points when last seen": a number, or null when never stored. */
export function parseSeenPoints(raw: unknown): number | null {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? raw : null;
}
