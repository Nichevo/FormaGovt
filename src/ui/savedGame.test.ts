import { describe, expect, it } from 'vitest';
import { PARTIES, PARTY_BY_ID } from '../data/parties';
import { SCENARIOS } from '../data/scenarios';
import { createGame, makeOffer, waitDay, waitForNews, type GameState } from '../engine/game';
import type { Offer } from '../engine/negotiation';
import { LATEST_RULES } from '../engine/rules';
import { allocateSeats } from '../engine/seats';
import { checkSavedGame } from './savedGame';
import { cleanRecords, daysOf, replayOf, type PlayRecord } from './history';

const scenario = SCENARIOS[0]!;
const result = allocateSeats(scenario);
const offer: Offer = { partnerId: 'act', partnerPolicyIds: PARTY_BY_ID.act!.policies.slice(0, 5).map((p) => p.id), playerPolicyIds: ['nat-no-new-taxes'], portfolios: [], arrangement: 'coalition' };

function saved() {
  let game = createGame({
    player: PARTY_BY_ID.national!,
    parties: PARTIES,
    seats: Object.fromEntries(result.parties.map((p) => [p.partyId, p.total])),
    majority: result.majority,
    totalSeats: result.totalSeats,
    seed: 5,
    rules: LATEST_RULES,
    leadershipChallenges: true,
  });
  game = waitDay(makeOffer(game, PARTIES, offer), PARTIES);
  const setup = { playerId: 'national', scenarioId: scenario.id, scenarioLabel: scenario.label, variance: 'off' as const, seed: 5, days: 21, rules: LATEST_RULES, challenges: true, turnout: null, ease: 0, daily: false, result, startedAt: 1 };
  return { format: 1, setup, game, drafts: { act: offer }, selectedId: 'act', hintUsed: true };
}

describe('saved games', () => {
  it('plays on exactly as if it had never been closed', () => {
    const before = saved();
    const after = checkSavedGame(JSON.parse(JSON.stringify(before)))!;
    expect(after).not.toBeNull();
    const finish = (g: GameState) => {
      while (g.outcome === 'playing') g = waitForNews(g, PARTIES);
      return JSON.stringify(g);
    };
    expect(finish(after.game)).toBe(finish(before.game));
  });

  it('ignores anything damaged, finished or from data the game no longer has', () => {
    const bad = (change: (s: any) => void) => {
      const s = JSON.parse(JSON.stringify(saved()));
      change(s);
      return checkSavedGame(s);
    };
    expect(checkSavedGame(null)).toBeNull();
    expect(checkSavedGame('x')).toBeNull();
    expect(bad((s) => delete s.game.partners)).toBeNull();
    expect(bad((s) => (s.game.outcome = 'won'))).toBeNull();
    expect(bad((s) => (s.format = 2))).toBeNull();
    expect(bad((s) => (s.setup.scenarioId = 'gone'))).toBeNull();
    expect(bad((s) => (s.game.partners.act.deal = { ...offer, partnerPolicyIds: ['act-gone'] }))).toBeNull();
  });
});

describe('past games', () => {
  const record: PlayRecord = { id: 'a', at: '2026-12-01T00:00:00.000Z', playerId: 'act', scenarioId: 'poll-average', scenarioLabel: 'Poll', variance: 'off', seed: 1, outcome: 'won', score: 50, partners: ['national'] };

  it('replays at the length it was played at', () => {
    expect(replayOf({ ...record, days: 10, rules: '1.3' }).days).toBe(10);
    expect(daysOf({ ...record, rules: '1.2' })).toBe(21);
    expect(daysOf(record)).toBe(21);
    expect(daysOf({ ...record, at: '2026-10-20T00:00:00.000Z' })).toBe(10);
  });

  it('drops damaged records and details from an imported file', () => {
    expect(cleanRecords({})).toEqual([]);
    expect(cleanRecords([null, 3, {}, { ...record, at: 'never' }])).toEqual([]);
    const [r] = cleanRecords([{ ...record, partners: ['act', { x: 1 }, null], rules: '9', turnout: { enrol: 'x' }, days: 'long', ease: 99 }]);
    expect(r).toMatchObject({ partners: ['act'], turnout: null, ease: 4 });
    expect(r).not.toHaveProperty('rules');
    expect(r).not.toHaveProperty('days');
  });
});
