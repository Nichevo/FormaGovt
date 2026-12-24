import { colourOf } from './colours';
import { useRef, useState } from 'react';
import { PARTY_BY_ID } from '../data/parties';
import { clearHistory, exportHistory, importHistory, loadHistory, replayOf, type PlayRecord } from './history';
import type { Challenge } from './share';

const SHOWN = 10;

/** Past games kept in this browser, with a way to replay the same setup. */
export function HistoryPanel({ onReplay }: { onReplay: (c: Challenge) => void }) {
  const [records, setRecords] = useState<PlayRecord[]>(loadHistory);
  const [note, setNote] = useState('');
  const [all, setAll] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <section className="panel">
      <h2>Your past games</h2>
      {records.length === 0 ? (
        <p className="muted">Finished games appear here. They are saved in this browser only.</p>
      ) : (
        <ul className="history">
          {records.slice(0, all ? undefined : SHOWN).map((r) => {
            const party = PARTY_BY_ID[r.playerId];
            return (
              <li key={r.id} style={{ borderLeftColor: colourOf(r.playerId) }}>
                <span>
                  <strong>{party?.name ?? r.playerId}</strong>{' '}
                  {r.outcome === 'won'
                    ? `formed a government${r.partners.length ? ` with ${r.partners.map((id) => PARTY_BY_ID[id]?.shortName ?? id).join(', ')}` : ''}, score ${r.score}`
                    : r.lostTo === 'rival'
                      ? 'lost to the rival bloc'
                      : r.lostTo === 'caucus'
                        ? 'replaced as leader by the caucus'
                        : 'no majority, snap election'}
                  <span className="muted small">
                    {' '}
                    · {r.scenarioLabel}
                    {r.daily ? ' (daily)' : ''} · v{r.rules ?? '1.1'} rules{r.days ? ` · ${r.days} days` : ''}{r.ease ? ` · ease ${r.ease}` : ''} · {new Date(r.at).toLocaleDateString('en-NZ')}
                  </span>
                </span>
                <button type="button" onClick={() => onReplay(replayOf(r))}>
                  Replay
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {records.length > SHOWN && (
        <button type="button" className="link" onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : `Show all ${records.length} games`}
        </button>
      )}
      <div className="row-buttons">
        {records.length > 0 && (
          <button type="button" onClick={exportHistory}>
            Export
          </button>
        )}
        <button type="button" onClick={() => fileInput.current?.click()}>
          Import
        </button>
        {records.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (confirm('Delete your saved games from this browser?')) {
                clearHistory();
                setRecords([]);
              }
            }}
          >
            Clear
          </button>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="application/json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              const before = records.length;
              const merged = await importHistory(file);
              setRecords(merged);
              setNote(merged.length > before ? 'Imported.' : 'No new games found in that file.');
            } catch {
              setNote('That file could not be read.');
            }
            e.target.value = '';
          }}
        />
        {note && <span className="muted small">{note}</span>}
      </div>
    </section>
  );
}
