import { PARTIES, PARTY_BY_ID } from '../data/parties';
import { summarise, type GameState } from '../engine/game';
import type { Offer } from '../engine/negotiation';
import { isRulesVersion } from '../engine/rules';
import { SCENARIOS } from '../data/scenarios';
import type { GameSetup } from './App';
import { readJson, writeJson } from './storage';

/** A game in progress, kept in this browser so a refresh or a closed tab does not lose it. */
export interface SavedGame {
  setup: GameSetup;
  game: GameState;
  drafts: Record<string, Offer>;
  selectedId: string;
  hintUsed: boolean;
}

const KEY = 'formagovt.current';
const FORMAT = 1;

/** Returns false when the browser would not keep it (storage full or blocked). */
export function saveGame(saved: SavedGame): boolean {
  return writeJson(KEY, { format: FORMAT, ...saved });
}

export function clearSavedGame(): void {
  writeJson(KEY, null);
}

/** The saved game, or null if there is none or it can no longer be played as it was. */
export function loadSavedGame(): SavedGame | null {
  return checkSavedGame(readJson<unknown>(KEY, null));
}

const POLICY_IDS = new Set(PARTIES.flatMap((p) => p.policies.map((policy) => policy.id)));

/** Checks a stored game by its shape, then by whether the engine can read it. */
export function checkSavedGame(value: unknown): SavedGame | null {
  try {
    const v = value as SavedGame & { format: number };
    if (!v || v.format !== FORMAT) return null;
    const { setup, game, drafts, selectedId, hintUsed } = v;
    if (game.outcome !== 'playing' || game.playerId !== setup.playerId || !PARTY_BY_ID[game.playerId]) return null;
    if (!isRulesVersion(setup.rules) || !isRulesVersion(game.rules)) return null;
    if (!SCENARIOS.some((s) => s.id === setup.scenarioId)) return null;
    if (![game.day, game.days, game.majority, game.totalSeats, game.seed].every(Number.isFinite)) return null;
    if (!Object.keys(game.partners).every((id) => PARTY_BY_ID[id])) return null;
    // A later version of the game may have dropped a policy that this one was played with.
    const offers = [
      ...Object.values(drafts),
      ...Object.values(game.partners).flatMap((p) => [p.deal, p.pendingDeal, p.rivalDeal?.offer]),
      ...game.log.map((l) => l.offer),
    ].filter((o): o is Offer => !!o);
    if (!offers.every((o) => [...o.partnerPolicyIds, ...o.playerPolicyIds].every((id) => POLICY_IDS.has(id)))) return null;
    summarise(game, PARTIES);
    return { setup, game, drafts, selectedId: game.partners[selectedId] ? selectedId : '', hintUsed: !!hintUsed };
  } catch {
    return null;
  }
}
