import { BASELINE, formatBalance, formatChange, type Budget } from '../engine/budget';
import { REVOLT_BELOW, type VoterMood } from '../engine/voters';
import { Explain } from './Explain';

export function BudgetMeter({ budget, preview, onOpen }: { budget: Budget; preview?: Budget; onOpen: () => void }) {
  const shown = preview ?? budget;
  return (
    <div className="meter">
      <div className="meter-label">
        Budget {BASELINE.year} <Explain topic="budget" label="budget" />
      </div>
      <div className={`meter-value ${shown.balance < 0 ? 'bad' : ''}`}>{formatBalance(shown.balance)}</div>
      <div className="muted small">
        {formatChange(shown.change)} on Treasury's forecast
        {preview && preview.change !== budget.change && ` (now ${formatChange(budget.change)})`}
      </div>
      <button type="button" className="link small" onClick={onOpen}>
        Budget detail
      </button>
    </div>
  );
}

/** With no deals yet there is nothing for voters to judge, so `started` false shows that instead of a score. */
export function MoodMeter({ mood, preview, started }: { mood: VoterMood; preview?: VoterMood; started: boolean }) {
  const shown = preview ?? mood;
  return (
    <div className="meter">
      <div className="meter-label">
        Your voters <Explain topic="mood" label="voter mood" />
      </div>
      {!started && !preview ? (
        <div className="muted">Nothing to judge until you make a deal</div>
      ) : (
        <>
          <div className={`meter-value ${shown.revolt ? 'bad' : ''}`}>
            {shown.mood}/100{shown.revolt ? ' · revolt' : ''}
          </div>
          <div className="mood-bar" role="img" aria-label={`Voter mood ${shown.mood} out of 100`}>
            <div className="mood-fill" style={{ width: `${shown.mood}%` }} />
            <div className="mood-revolt" style={{ left: `${REVOLT_BELOW}%` }} />
          </div>
          {started && preview && preview.mood !== mood.mood && <div className="muted small">Now {mood.mood}</div>}
        </>
      )}
    </div>
  );
}
