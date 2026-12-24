import { readJson, writeJson } from './storage';
import type { Challenge } from './share';
import { VARIANCES } from './share';
import { isRulesVersion } from '../engine/rules';
import { clampEase } from '../engine/ease';
import { decodeTurnout, encodeTurnout } from '../engine/turnout';
import { DEFAULT_DAYS, SHORT_DAYS } from '../engine/game';
import { PARTIES } from '../data/parties';

export interface PlayRecord extends Required<Omit<Challenge, 'daily' | 'replay' | 'days' | 'rules' | 'challenges' | 'turnout' | 'ease'>> {
  /** Ease setting; games saved before v1.2.3 have none and played 0. */
  ease?: number;
  /** "Who votes?" changes the game started with. */
  turnout?: Challenge['turnout'];
  /** Rules version; games saved before v1.2 have none and played v1.1. */
  rules?: Challenge['rules'];
  challenges?: boolean;
  /** v1.2: the negotiator's hint was opened during the game. */
  hintUsed?: boolean;
  id: string;
  /** Length of talks; games saved before v1.3.2 have none (see daysOf). */
  days?: number;
  daily?: boolean;
  /** ISO time the game ended. */
  at: string;
  scenarioLabel: string;
  outcome: 'won' | 'lost';
  lostTo?: 'deadline' | 'rival' | 'caucus';
  score: number;
  partners: string[];
}

const KEY = 'formagovt.history';
const LIMIT = 50;

export function loadHistory(): PlayRecord[] {
  const list = readJson<unknown>(KEY, []);
  return cleanRecords(list);
}

/** Saves a finished game once, newest first. */
export function saveRecord(record: PlayRecord): PlayRecord[] {
  const list = [record, ...loadHistory().filter((r) => r.id !== record.id)].slice(0, LIMIT);
  writeJson(KEY, list);
  return list;
}

export function clearHistory(): void {
  writeJson(KEY, []);
}

export function exportHistory(): void {
  const blob = new Blob([JSON.stringify(loadHistory(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'formagovt-history.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Merges records from an exported file, ignoring anything that is not a play record. */
export async function importHistory(file: File): Promise<PlayRecord[]> {
  const parsed: unknown = JSON.parse(await file.text());
  const incoming = cleanRecords(parsed);
  const byId = new Map([...loadHistory(), ...incoming].map((r) => [r.id, r]));
  const list = [...byId.values()].sort((a, b) => b.at.localeCompare(a.at)).slice(0, LIMIT);
  writeJson(KEY, list);
  return list;
}

/** v1.1, which made three weeks the default, went live on 28 October 2026 (NZ time). */
const V11_RELEASED = '2026-10-27T11:00:00.000Z';

/** The length a past game was played at. Older records did not keep it, so it is the default of their day. */
export function daysOf(record: Pick<PlayRecord, 'days' | 'rules' | 'at'>): number {
  return record.days ?? (record.rules || record.at >= V11_RELEASED ? DEFAULT_DAYS : SHORT_DAYS);
}

/** The setup to replay a past game with. */
export function replayOf(record: PlayRecord): Challenge {
  return {
    scenarioId: record.scenarioId,
    variance: record.variance,
    seed: record.seed,
    playerId: record.playerId,
    days: daysOf(record),
    rules: record.rules ?? '1.1',
    challenges: !!record.challenges,
    turnout: record.turnout ?? null,
    ease: record.ease ?? 0,
    replay: true,
  };
}

/** Keeps the entries that are play records, dropping any optional detail that is damaged. */
export function cleanRecords(list: unknown): PlayRecord[] {
  if (!Array.isArray(list)) return [];
  return list.filter(isRecord).map((r) => {
    const { days, rules, turnout, ease, ...rest } = r;
    return {
      ...rest,
      variance: VARIANCES.includes(r.variance) ? r.variance : 'off',
      scenarioLabel: typeof r.scenarioLabel === 'string' ? r.scenarioLabel : r.scenarioId,
      partners: r.partners.filter((id) => typeof id === 'string'),
      ...(typeof days === 'number' && Number.isInteger(days) && days >= 5 && days <= 30 ? { days } : {}),
      ...(isRulesVersion(rules) ? { rules } : {}),
      ...(turnout ? { turnout: checkedTurnout(turnout) } : {}),
      ...(ease ? { ease: clampEase(ease) } : {}),
    };
  });
}

function checkedTurnout(turnout: NonNullable<PlayRecord['turnout']>): PlayRecord['turnout'] {
  try {
    return decodeTurnout(encodeTurnout(turnout), PARTIES.map((p) => p.id)) ?? null;
  } catch {
    return null;
  }
}

function isRecord(x: unknown): x is PlayRecord {
  const r = x as PlayRecord;
  return (
    typeof r === 'object' &&
    r !== null &&
    typeof r.id === 'string' &&
    typeof r.at === 'string' &&
    !Number.isNaN(Date.parse(r.at)) &&
    typeof r.playerId === 'string' &&
    typeof r.scenarioId === 'string' &&
    typeof r.seed === 'number' &&
    typeof r.score === 'number' &&
    (r.outcome === 'won' || r.outcome === 'lost') &&
    Array.isArray(r.partners)
  );
}
