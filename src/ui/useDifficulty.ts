import { useEffect, useState } from 'react';
import { rateDifficulty, type Difficulty } from '../engine/bot';
import type { RulesVersion } from '../engine/rules';
import { PARTIES } from '../data/parties';

const SEEDS = [11, 22, 33];

/**
 * Difficulty for each party from test plays of this setup. The plays are worked through
 * one at a time in the background, so changing a setting never freezes a slow phone.
 */
export function useDifficulty(setup: {
  seats: Record<string, number>;
  majority: number;
  totalSeats: number;
  days: number;
  rules: RulesVersion;
  ease: number;
}): Record<string, Difficulty> {
  const key = JSON.stringify(setup);
  const [ratings, setRatings] = useState<{ key: string; of: Record<string, Difficulty> }>({ key: '', of: {} });
  useEffect(() => {
    const queue = PARTIES.filter((p) => (setup.seats[p.id] ?? 0) > 0);
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      const party = queue.shift();
      if (!party) return;
      const rated = rateDifficulty(PARTIES, setup, SEEDS, party.id);
      setRatings((r) => ({ key, of: { ...(r.key === key ? r.of : {}), ...rated } }));
      timer = setTimeout(next, 20);
    };
    // A short wait first, so dragging a slider does not start a round of plays at every step.
    timer = setTimeout(next, 250);
    return () => clearTimeout(timer);
  }, [key]);
  return ratings.key === key ? ratings.of : {};
}
