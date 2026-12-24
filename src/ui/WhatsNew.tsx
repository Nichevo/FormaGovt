import { useState } from 'react';
import { readJson, writeJson } from './storage';
import { LATEST_RULES } from '../engine/rules';

const KEY = 'formagovt.seen-rules';

/** Shown once after a rules update, with what changed and how to play the old rules. */
export function WhatsNew() {
  const [seen, setSeen] = useState(() => readJson<string | null>(KEY, null) === LATEST_RULES);
  if (seen) return null;
  const close = () => {
    writeJson(KEY, LATEST_RULES);
    setSeen(true);
  };
  return (
    <section className="panel whats-new" aria-label="What's new">
      <h2>What's new in v{LATEST_RULES}</h2>
      <ul>
        <li>Your game is saved as you play. Close the page and pick it up again from the start screen.</li>
        <li>You need at least one signed deal to form a government short of a majority. Waiting it out no longer wins.</li>
        <li>A government can no longer promise two opposite policies, such as a new wealth tax and no new taxes.</li>
        <li>Parties backing you on confidence only no longer walk out over a red line. They vote against it instead.</li>
        <li>A party that walks away from you can now sign with the rival bloc.</li>
        <li>Replaying a past game keeps the length of its talks.</li>
        <li>Mark Mitchell is now National's deputy leader.</li>
      </ul>
      <p className="muted small">Prefer the old rules? Pick v1.2 or v1.1 under Rules before you start. Shared links keep the rules they were made with.</p>
      <button type="button" className="primary" onClick={close}>
        Got it
      </button>
    </section>
  );
}
