import { colourOf } from './colours';
import { clampEase, EASE_LABELS, MAX_EASE } from '../engine/ease';
import { useMemo, useState } from 'react';
import { allocateSeats } from '../engine/seats';
import { applyVariance, type VarianceLevel } from '../engine/variance';
import { randomSeed } from '../engine/random';
import { useDifficulty } from './useDifficulty';
import { PARTIES, PARTY_BY_ID } from '../data/parties';
import { SCENARIOS } from '../data/scenarios';
import { Hemicycle } from './Hemicycle';
import type { GameSetup } from './App';
import { Explain } from './Explain';
import { HistoryPanel } from './HistoryPanel';
import { AchievementsPanel } from './AchievementsPanel';
import { dailyChallenge, DAILY_SCENARIO_ID, DAILY_VARIANCE } from '../engine/daily';
import { DEFAULT_DAYS, SHORT_DAYS } from '../engine/game';
import type { Challenge } from './share';
import { LATEST_RULES, RULES_LABELS, RULES_VERSIONS, rulesFor, type RulesVersion } from '../engine/rules';
import { applyTurnout, defaultTurnout, isDefaultTurnout, type TurnoutSettings } from '../engine/turnout';
import { WhoVotes } from './WhoVotes';

const VARIANCE_LABELS: Record<Exclude<VarianceLevel, 'custom'>, string> = {
  off: 'Off: use the scenario exactly',
  'poll-error': 'Poll error: shares move by about 2 points',
  'election-night': 'Election night: bigger swings and seat upsets',
  'special-votes': 'Special votes: shift like past special votes, close seats re-rolled',
};

/** Special votes only make sense on an election-night count. */
const SPECIAL_VOTES_SCENARIOS = ['result-2026-night'];

/** Average stance across the policy groups, used to seat parties left to right. */
export function leftRight(partyId: string): number {
  const stances = Object.values(PARTY_BY_ID[partyId]?.issueStance ?? {});
  return stances.reduce((s, v) => s + v, 0) / Math.max(1, stances.length);
}

export function SetupScreen({
  initial,
  onStart,
  onReplay,
}: {
  /** A challenge link or replayed game to start from. */
  initial: Challenge | null;
  onStart: (setup: GameSetup) => void;
  onReplay: (challenge: Challenge) => void;
}) {
  const known = initial && SCENARIOS.some((s) => s.id === initial.scenarioId) ? initial : null;
  const [scenarioId, setScenarioId] = useState(known?.scenarioId ?? SCENARIOS[0]!.id);
  const [chosenVariance, setVariance] = useState<Exclude<VarianceLevel, 'custom'>>(known?.variance ?? 'off');
  const [seed, setSeed] = useState(() => known?.seed ?? randomSeed());
  // A link can carry any length of talks, so keep it unless the player changes it.
  const [days, setDays] = useState(known?.days ?? DEFAULT_DAYS);
  const short = days === SHORT_DAYS;
  const [rules, setRules] = useState<RulesVersion>(known?.rules ?? LATEST_RULES);
  const [challenges, setChallenges] = useState(known ? !!known.challenges : true);
  const [turnout, setTurnout] = useState<TurnoutSettings>(() => known?.turnout ?? defaultTurnout());
  const [playerId, setPlayerId] = useState<string | null>(
    known?.playerId && PARTY_BY_ID[known.playerId] ? known.playerId : null,
  );

  const scenario = SCENARIOS.find((s) => s.id === scenarioId)!;
  const specialVotesAllowed = SPECIAL_VOTES_SCENARIOS.includes(scenarioId);
  const variance = chosenVariance === 'special-votes' && !specialVotesAllowed ? 'off' : chosenVariance;
  const [ease, setEase] = useState(() => clampEase(known?.ease));
  const unchanged = useMemo(
    () => allocateSeats(applyVariance(scenario, { level: variance, seed })),
    [scenario, variance, seed],
  );
  // Turnout changes come first, then the same variance, so the seed still means the same swing.
  const result = useMemo(
    () => (isDefaultTurnout(turnout) ? unchanged : allocateSeats(applyVariance(applyTurnout(scenario, turnout), { level: variance, seed }))),
    [unchanged, scenario, turnout, variance, seed],
  );
  // Difficulty depends on the result, so rate it from test plays of this one.
  const difficulty = useDifficulty({
    seats: Object.fromEntries(result.parties.map((p) => [p.partyId, p.total])),
    majority: result.majority,
    totalSeats: result.totalSeats,
    days,
    rules,
    ease,
  });
  const leadership = rulesFor(rules).caucusFloor;
  const ordered = [...result.parties].sort((a, b) => b.total - a.total);
  const byPosition = [...result.parties].sort((a, b) => leftRight(a.partyId) - leftRight(b.partyId));
  const seatsOf = (id: string) => result.parties.find((p) => p.partyId === id)?.total ?? 0;
  const canPlay = (id: string) => seatsOf(id) > 0;

  return (
    <>
      {known?.daily ? (
        <section className="panel challenge-note">
          Today's challenge: everyone in New Zealand gets the same party and the same result today, the real one
          with small random swings. A new challenge starts at midnight.
        </section>
      ) : (
        known && (
          <section className="panel challenge-note">
            {known.replay
              ? 'You are replaying one of your own games: the same election result and party. Change anything you like.'
              : `You are playing a shared setup: the same election result${known.playerId ? ' and party' : ''} as the person who sent it. Change anything you like.`}
          </section>
        )
      )}
      {!known?.daily && (
        <div className="start-row">
          <button
            type="button"
            onClick={() => {
              const base = SCENARIOS.find((s) => s.id === DAILY_SCENARIO_ID)!;
              const daily = dailyChallenge(PARTIES, (s) =>
                Object.fromEntries(
                  allocateSeats(applyVariance(base, { level: DAILY_VARIANCE, seed: s })).parties.map((p) => [
                    p.partyId,
                    p.total,
                  ]),
                ),
              );
              onReplay({ ...daily, days: DEFAULT_DAYS, rules: LATEST_RULES, challenges: true, ease: 0, daily: true });
            }}
          >
            Play today's challenge
          </button>
        </div>
      )}
      <section className="panel">
        <h2>1. Election result</h2>
        <div className="controls">
          <label>
            Seats from
            <select value={scenarioId} onChange={(e) => setScenarioId(e.target.value)}>
              {SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Variance
            <select value={variance} onChange={(e) => setVariance(e.target.value as typeof variance)}>
              {Object.entries(VARIANCE_LABELS)
                .filter(([id]) => id !== 'special-votes' || specialVotesAllowed)
                .map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {variance === 'special-votes' && <Explain topic="special-votes" label="special votes" />}
          {variance !== 'off' && (
            <button type="button" onClick={() => setSeed(randomSeed())}>
              Re-roll (seed {seed})
            </button>
          )}
        </div>
        <p className="muted">
          {scenario.description}{' '}
          {scenario.sourceUrl && (
            <a href={scenario.sourceUrl} target="_blank" rel="noreferrer">
              Source
            </a>
          )}
        </p>

        <WhoVotes value={turnout} onChange={setTurnout} partyVote={scenario.partyVote} before={unchanged} after={result} />

        <Hemicycle parties={byPosition} otherSeats={result.otherElectorates} totalSeats={result.totalSeats} />
        <p className="majority">
          {result.totalSeats} seats, so a government needs <strong>{result.majority}</strong>
          {result.overhang > 0 && ` (includes ${result.overhang} overhang)`}. <Explain topic="majority" label="majority" />
        </p>

        <table className="seats">
          <thead>
            <tr>
              <th>Party</th>
              <th>
                Vote <Explain topic="threshold" label="threshold" />
              </th>
              <th>Electorates</th>
              <th>
                Seats <Explain topic="sainte-lague" label="seat allocation" />
              </th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((p) => {
              const party = PARTY_BY_ID[p.partyId]!;
              return (
                <tr key={p.partyId} className={p.qualified ? '' : 'out'}>
                  <td>
                    <span className="swatch" style={{ background: colourOf(party.id) }} />
                    {party.name}
                  </td>
                  <td>{p.votePercent.toFixed(1)}%</td>
                  <td>{p.electorates}</td>
                  <td>
                    {p.total}
                    {p.overhang > 0 && (
                      <span className="muted">
                        {' '}
                        (+{p.overhang} overhang <Explain topic="overhang" label="overhang" />)
                      </span>
                    )}
                    {!p.qualified && <span className="muted"> below 5%</span>}
                  </td>
                </tr>
              );
            })}
            {result.otherElectorates > 0 && (
              <tr>
                <td>
                  <span className="swatch" style={{ background: '#9a9a9a' }} />
                  Independent
                </td>
                <td></td>
                <td>{result.otherElectorates}</td>
                <td>{result.otherElectorates}</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2>2. Choose your party</h2>
        <p className="muted small">
          Difficulty is rated for this result by test plays: easy if a simple strategy usually forms a government, hard if
          it never does. Hard parties can still win: the test plays only try simple deals.
        </p>
        <ul className="party-grid">
          {PARTIES.map((party) => {
            const seats = seatsOf(party.id);
            const selected = playerId === party.id;
            return (
              <li key={party.id}>
                <button
                  type="button"
                  className={`party-card ${selected ? 'selected' : ''}`}
                  style={{ borderTopColor: colourOf(party.id) }}
                  disabled={!canPlay(party.id)}
                  aria-pressed={selected}
                  onClick={() => setPlayerId(party.id)}
                >
                  <div className="party-head">
                    <strong>{party.name}</strong>
                    {difficulty[party.id] && (
                      <span className={`badge ${difficulty[party.id]}`}>{difficulty[party.id]}</span>
                    )}
                  </div>
                  <div className="muted">
                    {seats} seat{seats === 1 ? '' : 's'} · {party.people.filter((p) => p.isKeyFigure).map((p) => p.name).join(', ')}
                  </div>
                  <ul className="flagships">
                    {party.policies
                      .filter((p) => p.weight >= 5)
                      .map((p) => (
                        <li key={p.id}>
                          {p.isBottomLine ? '🔒 ' : '★ '}
                          {p.title}
                        </li>
                      ))}
                  </ul>
                  {!canPlay(party.id) && <div className="muted">No seats in this result</div>}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="start-row">
          <label className="check">
            <input type="checkbox" checked={short} onChange={() => setDays(short ? DEFAULT_DAYS : SHORT_DAYS)} />
            <span>
              Short game ({SHORT_DAYS} days of talks instead of {DEFAULT_DAYS})
              {!short && days !== DEFAULT_DAYS && `. This setup uses ${days} days`}
            </span>
          </label>
          <fieldset className="rules-picker">
            <legend>
              Rules <Explain topic="rules" label="rules versions" />
            </legend>
            {RULES_VERSIONS.map((v) => (
              <label key={v} className="check">
                <input type="radio" name="rules" checked={rules === v} onChange={() => setRules(v)} />
                <span>
                  <strong>{RULES_LABELS[v].label}</strong> <span className="muted small">{RULES_LABELS[v].detail}</span>
                </span>
              </label>
            ))}
            <label className="check">
              <input type="checkbox" disabled={!leadership} checked={leadership && challenges} onChange={() => setChallenges(!challenges)} />
              <span>
                Leadership challenges: if your voters stay unhappy, your caucus warns you, then may vote you out{' '}
                <Explain topic="leadership" label="leadership challenges" />
                {!leadership && <span className="muted small"> (not in the v1.1 rules)</span>}
              </span>
            </label>
          </fieldset>
          <label className="ease-picker">
            <span>
              Ease: <strong>{EASE_LABELS[ease]}</strong>{' '}
              <Explain topic="ease" label="the Ease setting" />
            </span>
            <input
              type="range"
              min={0}
              max={MAX_EASE}
              step={1}
              value={ease}
              onChange={(e) => setEase(clampEase(e.target.value))}
              aria-valuetext={EASE_LABELS[ease]}
            />
            <span className="muted small">
              {ease === 0
                ? 'The normal rules: parties drive a hard bargain.'
                : 'Other parties accept a little less, trust you a little more, and the rival bloc starts later. Shown on your result.'}
            </span>
          </label>
        </div>
        <div className="start-bar">
          <button
            type="button"
            className="primary"
            disabled={!playerId || !canPlay(playerId)}
            onClick={() =>
              playerId &&
              onStart({
                playerId,
                result,
                seed,
                scenarioId,
                variance,
                scenarioLabel: scenario.label,
                startedAt: Date.now(),
                days,
                rules,
                challenges: leadership && challenges,
                turnout: isDefaultTurnout(turnout) ? null : turnout,
                ease,
                // Still the daily game only if nothing was changed.
                daily:
                  !!known?.daily &&
                  known.seed === seed &&
                  known.variance === variance &&
                  known.scenarioId === scenarioId &&
                  known.playerId === playerId &&
                  days === DEFAULT_DAYS &&
                  rules === LATEST_RULES &&
                  challenges &&
                  ease === 0 &&
                  isDefaultTurnout(turnout),
              })
            }
          >
            {playerId ? `Start negotiating as ${PARTY_BY_ID[playerId]!.name}` : 'Pick a party to start'}
          </button>
        </div>
      </section>
      <HistoryPanel onReplay={onReplay} />
      <AchievementsPanel />
    </>
  );
}
