import { describe, expect, it } from 'vitest';
import { PARTIES, PARTY_BY_ID } from '../data/parties';
import { SCENARIOS } from '../data/scenarios';
import { playBot } from './bot';
import { budgetFor } from './budget';
import { cabinetOf } from './cabinet';
import {
  allowedOffer,
  clashesFor,
  confidenceVote,
  createGame,
  FRAGILE_SCORE_CAP,
  makeOffer,
  oppositesIn,
  programmeOf,
  summarise,
  waitDay,
  type GameState,
} from './game';
import { oppositesOf, OVERLAPS } from './links';
import links from '../data/policy-links.json';
import { evaluateOffer, type Offer } from './negotiation';
import { contextFor } from './game';
import { rulesFor, type RulesVersion } from './rules';
import { allocateSeats } from './seats';

const setupFor = (scenarioId: string) => {
  const r = allocateSeats(SCENARIOS.find((s) => s.id === scenarioId)!);
  return { seats: Object.fromEntries(r.parties.map((p) => [p.partyId, p.total])), majority: r.majority, totalSeats: r.totalSeats };
};
const official = setupFor('result-2026-official');
const game = (playerId: string, rules: RulesVersion = '1.3', scenario = official): GameState =>
  createGame({ player: PARTY_BY_ID[playerId]!, parties: PARTIES, ...scenario, seed: 5, rules });
const offer = (partnerId: string, o: Partial<Offer> = {}): Offer => ({
  partnerId,
  partnerPolicyIds: [],
  playerPolicyIds: [],
  portfolios: [],
  arrangement: 'coalition',
  ...o,
});
const sign = (g: GameState, deals: Offer[]): GameState => ({
  ...g,
  partners: { ...g.partners, ...Object.fromEntries(deals.map((deal) => [deal.partnerId, { ...g.partners[deal.partnerId]!, status: 'signed' as const, deal, agreedWith: [] }])) },
});
const waitOut = (g: GameState): GameState => {
  while (g.outcome === 'playing') g = waitDay(g, PARTIES);
  return g;
};

describe('v1.3 rules', () => {
  it('keeps every v1.2 rule and links only to real policies', () => {
    expect(rulesFor('1.3')).toEqual({ ...rulesFor('1.2'), version: '1.3', repairs: true });
    const ids = new Set(PARTIES.flatMap((p) => p.policies.map((x) => x.id)));
    for (const id of [...links.opposites.flat(), ...OVERLAPS.flat()]) expect(ids, id).toContain(id);
  });

  it('does not form a government for a player who signs nothing', () => {
    const seats = setupFor('election-2017');
    const old = waitOut(game('national', '1.2', seats));
    const now = waitOut(game('national', '1.3', seats));
    expect(old.outcome).toBe('won');
    expect(now.outcome).toBe('lost');
    expect(now.lostTo).not.toBe('caucus');
  });

  it('caps the score of a fragile minority', () => {
    const deals = [offer('act', { playerPolicyIds: PARTY_BY_ID.national!.policies.map((p) => p.id) }), offer('nzfirst')];
    const g: GameState = { ...sign(game('national'), deals), outcome: 'won', govType: 'fragile-minority' };
    expect(summarise(g, PARTIES).score).toBe(FRAGILE_SCORE_CAP);
    expect(summarise({ ...g, rules: '1.2' }, PARTIES).score).toBeGreaterThan(FRAGILE_SCORE_CAP);
  });

  it('keeps opposites out of one offer and out of one programme', () => {
    const g = game('national');
    const both = offer('opportunity', { partnerPolicyIds: ['opp-land-tax'], playerPolicyIds: ['nat-no-new-taxes'] });
    expect(oppositesIn(g, both)).toEqual([{ id: 'opp-land-tax', withId: 'nat-no-new-taxes' }]);
    expect(allowedOffer(g, both).playerPolicyIds).toEqual([]);
    expect(allowedOffer(g, both).partnerPolicyIds).toEqual(['opp-land-tax']);
    // A select committee referral enacts nothing, so it does not clash.
    expect(oppositesIn(g, { ...both, commitments: { 'opp-land-tax': 'committee' } })).toEqual([]);

    const signed = sign(g, [offer('nzfirst', { partnerPolicyIds: ['nzf-paris-exit'] })]);
    const next = offer('opportunity', { partnerPolicyIds: ['opp-paris'] });
    expect(oppositesIn(signed, next)).toEqual([{ id: 'opp-paris', withId: 'nzf-paris-exit', partnerId: 'nzfirst' }]);
    expect(allowedOffer(signed, next).partnerPolicyIds).toEqual([]);
    expect(allowedOffer({ ...signed, rules: '1.2' }, next).partnerPolicyIds).toEqual(['opp-paris']);
  });

  it('budgets two versions of the same idea once, at the larger figure', () => {
    const pols = ['grn-wealth-tax', 'tpm-wealth-tax'].map((id) => PARTIES.flatMap((p) => p.policies).find((p) => p.id === id)!);
    const each = pols.map((p) => budgetFor([p]).change);
    expect(budgetFor(pols).change).toBe(each[0]! + each[1]!);
    expect(budgetFor(pols, [], true).change).toBe(Math.max(...each));
    expect(budgetFor(pols, [], true).overlapping).toHaveLength(1);
  });

  it('lets support partners stay when a policy crosses their red line', () => {
    const g = sign(game('national'), [offer('opportunity', { arrangement: 'abstain' })]);
    const programme = PARTY_BY_ID.act!.policies;
    expect(clashesFor({ ...g, rules: '1.2' }, PARTIES, programme, 'opportunity')?.severity).toBe('red-line');
    expect(clashesFor(g, PARTIES, programme, 'opportunity')).toBeNull();
    const cs = sign(game('national'), [offer('opportunity', { arrangement: 'confidence-supply' })]);
    expect(clashesFor(cs, PARTIES, programme, 'opportunity')?.severity).toBe('opposes');
    const coalition = sign(game('national'), [offer('opportunity')]);
    expect(clashesFor(coalition, PARTIES, programme, 'opportunity')?.severity).toBe('red-line');
  });

  it('has a coalition partner ask for at least one cabinet role', () => {
    const all = (id: string) => PARTY_BY_ID[id]!.policies.map((p) => p.id);
    const o = offer('nzfirst', { partnerPolicyIds: all('nzfirst') });
    const reply = (rules: RulesVersion) => evaluateOffer(o, contextFor(game('national', rules), PARTIES, o));
    expect(reply('1.2').counter?.addPortfolio).toBeUndefined();
    expect(reply('1.3').counter?.addPortfolio).toBeDefined();
  });

  it('counts votes and abstentions separately, and only cabinet parties make a grand coalition', () => {
    const g = sign(game('national'), [offer('act'), offer('nzfirst'), offer('opportunity', { arrangement: 'abstain' })]);
    expect(confidenceVote(g)).toEqual({ votes: 65, abstaining: 7, needed: 62 });
    const outside = waitDay(sign(game('national'), [offer('labour', { arrangement: 'confidence-supply' })]), PARTIES);
    expect(outside).toMatchObject({ outcome: 'won', govType: 'minority' });
    const inside = waitDay(sign(game('national'), [offer('labour')]), PARTIES);
    expect(inside).toMatchObject({ outcome: 'won', govType: 'grand-coalition' });
  });

  it('never gives the Prime Minister the deputy role as well', () => {
    for (const p of PARTIES) {
      const [pm, deputy] = cabinetOf(game(p.id), PARTIES);
      expect(deputy!.role).toBe('Deputy Prime Minister');
      expect(deputy!.person).not.toBe(pm!.person);
    }
  });

  it('stops a two-day offer when the first day ends the talks', () => {
    // NZ First signs the same day, so the government forms at the end of day one.
    const g = sign(game('national'), [offer('act'), offer('opportunity', { arrangement: 'abstain' })]);
    const nzf = PARTY_BY_ID.nzfirst!;
    const big = offer('nzfirst', {
      partnerPolicyIds: nzf.policies.filter((p) => p.id !== 'nzf-paris-exit').map((p) => p.id),
      playerPolicyIds: ['nat-surplus', 'nat-trade'],
      portfolios: ['foreign-affairs'],
    });
    const after = makeOffer({ ...g, day: 21 }, PARTIES, big);
    expect(after.outcome).toBe('won');
    expect(after.day).toBeLessThanOrEqual(21);
  });

  it('plays whole games without an opposite pair, a repeated headline or a day past the end', () => {
    for (const scenarioId of ['result-2026-official', 'result-2026-night', 'election-2017']) {
      for (const p of PARTIES) {
        const s = setupFor(scenarioId);
        if (!s.seats[p.id]) continue;
        for (const seed of [1, 2]) {
          const { game: g } = playBot(p, PARTIES, { ...s, seed, rules: '1.3', leadershipChallenges: true }, seed === 1 ? 'closest' : 'seats');
          expect(g.day).toBeLessThanOrEqual(g.days);
          const signed = Object.values(g.partners).filter((x) => x.status === 'signed');
          if (g.outcome === 'won') expect(signed.length).toBeGreaterThan(0);
          const ids = programmeOf(g, PARTIES, false).filter((x) => !x.commitment).map((x) => x.id);
          if (signed.length) for (const id of ids) for (const other of oppositesOf(id)) expect(ids).not.toContain(other);
          const news = g.news.map((n) => `${n.day} ${n.text}`);
          expect(new Set(news).size).toBe(news.length);
        }
      }
    }
  });
});

describe('the rival bloc and stated positions', () => {
  it('leaves out a policy a likely ally has publicly refused, so both can sign', () => {
    // Playing Labour on election night: National leads the rival and needs both ACT and NZ First.
    const g = waitOut(game('labour', '1.3', setupFor('result-2026-night')));
    expect(g.partners.act!.rivalDeal!.offer.partnerPolicyIds).not.toContain('act-super-age');
    expect(g.partners.nzfirst!.rivalBlocked).toBeFalsy();
    expect(g.lostTo).toBe('rival');
  });
});
