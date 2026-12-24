import { describe, expect, it } from 'vitest';
import { reactionTo } from '../engine/negotiation';
import { PARTIES, PARTY_BY_ID } from './parties';
import { POSITIONS } from './positions';

const policy = (id: string) => PARTIES.flatMap((p) => p.policies).find((p) => p.id === id)!;

describe('stated positions', () => {
  it('each name a real party and someone else\'s policy, once', () => {
    for (const s of POSITIONS) {
      expect(PARTY_BY_ID[s.partyId], s.partyId).toBeDefined();
      expect(policy(s.policyId), s.policyId).toBeDefined();
      expect(PARTY_BY_ID[s.partyId]!.policies.some((p) => p.id === s.policyId)).toBe(false);
    }
    expect(new Set(POSITIONS.map((s) => `${s.partyId} ${s.policyId}`)).size).toBe(POSITIONS.length);
  });

  it('replace the estimated reaction, and a compromise is never a stated red line', () => {
    expect(reactionTo(PARTY_BY_ID.national!, policy('nzf-paris-exit'))).toBe(-2);
    expect(reactionTo(PARTY_BY_ID.national!, policy('opp-paris'))).toBe(1);
    expect(reactionTo(PARTY_BY_ID.nzfirst!, policy('act-super-age'))).toBe(-2);
    expect(reactionTo(PARTY_BY_ID.nzfirst!, { ...policy('act-super-age'), isCompromise: true })).toBe(-1);
  });
});

describe('costings by year', () => {
  it('agree with the headline 2028/29 figure', () => {
    for (const p of PARTIES.flatMap((x) => x.policies)) if (p.fiscalByYear) expect(p.fiscalByYear[2], p.id).toBe(p.fiscalImpactNZDm);
  });
});
