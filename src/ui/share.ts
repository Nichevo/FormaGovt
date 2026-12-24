import type { VarianceLevel } from '../engine/variance';
import { isRulesVersion, rulesFor, type RulesVersion } from '../engine/rules';
import { decodeTurnout, encodeTurnout, isDefaultTurnout, type TurnoutSettings } from '../engine/turnout';
import { PARTIES } from '../data/parties';
import { clampEase } from '../engine/ease';

/** Everything needed to replay the same election result and party. */
export interface Challenge {
  scenarioId: string;
  variance: Exclude<VarianceLevel, 'custom'>;
  seed: number;
  playerId?: string;
  /** Length of talks in days; links made before v1.1 have none and play the original ten. */
  days?: number;
  /** Rules version; links made before v1.2 have none and play v1.1. */
  rules?: RulesVersion;
  /** v1.2 leadership challenges setting. */
  challenges?: boolean;
  /** "Who votes?" changes to enrolment and turnout; null or missing plays the scenario as is. */
  turnout?: TurnoutSettings | null;
  /** Ease setting, 0 (normal rules, the hardest) to 4; links without one play 0. */
  ease?: number;
  /** Set when this is today's daily challenge; never part of a link. */
  daily?: boolean;
  /** Set when replaying one of your own games; never part of a link. */
  replay?: boolean;
}

export const VARIANCES = ['off', 'poll-error', 'election-night', 'special-votes'] as const;

/** Links shared before talks became three weeks long keep their ten days. */
const LEGACY_DAYS = 10;

export function challengeHash(c: Challenge): string {
  const params = new URLSearchParams({ s: c.scenarioId, v: c.variance, seed: String(c.seed) });
  if (c.playerId) params.set('p', c.playerId);
  if (c.days) params.set('d', String(c.days));
  if (c.rules && c.rules !== '1.1') params.set('r', c.rules);
  if (rulesFor(c.rules).caucusFloor && c.challenges) params.set('c', '1');
  if (c.turnout && !isDefaultTurnout(c.turnout)) params.set('w', encodeTurnout(c.turnout));
  if (c.ease) params.set('e', String(c.ease));
  return `#play?${params.toString()}`;
}

export function challengeUrl(c: Challenge): string {
  return `${location.origin}${location.pathname}${challengeHash(c)}`;
}

/** Reads a challenge from a "#play?..." hash; anything malformed is ignored. */
export function parseChallenge(hash: string): Challenge | null {
  if (!hash.startsWith('#play?')) return null;
  const params = new URLSearchParams(hash.slice('#play?'.length));
  const scenarioId = params.get('s');
  const variance = params.get('v') as Challenge['variance'] | null;
  const seed = Number(params.get('seed'));
  if (!scenarioId || !variance || !VARIANCES.includes(variance) || !Number.isInteger(seed)) return null;
  const d = Number(params.get('d'));
  const days = Number.isInteger(d) && d >= 5 && d <= 30 ? d : LEGACY_DAYS;
  const r = params.get('r');
  const rules: RulesVersion = isRulesVersion(r) ? r : '1.1';
  const turnout = decodeTurnout(params.get('w'), PARTIES.map((p) => p.id)) ?? null;
  return { scenarioId, variance, seed, playerId: params.get('p') ?? undefined, days, rules, challenges: rulesFor(rules).caucusFloor && params.get('c') === '1', turnout, ease: clampEase(params.get('e')) };
}

/** Uses the phone's share sheet where there is one, otherwise copies the link. */
export async function shareLink(url: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) {
      await navigator.share({ title: 'FormaGovt', text, url });
      return 'shared';
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
