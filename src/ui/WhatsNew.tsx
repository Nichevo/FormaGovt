import { useState } from 'react';
import { readJson, writeJson } from './storage';

const KEY = 'formagovt.seen-news';
/** Change this with the list below, so everyone sees the new list once. */
const NEWS_VERSION = '1.4';

/** Shown once after a release that changes play, with what changed. */
export function WhatsNew() {
  const [seen, setSeen] = useState(() => readJson<string | null>(KEY, null) === NEWS_VERSION);
  if (seen) return null;
  const close = () => {
    writeJson(KEY, NEWS_VERSION);
    setSeen(true);
  };
  return (
    <section className="panel whats-new" aria-label="What's new">
      <h2>What's new in v{NEWS_VERSION}</h2>
      <ul>
        <li>Costings now follow the fiscal plans Labour, ACT and the Greens published in October, year by year.</li>
        <li>Parties react to each other's policies as they have said they would, with a source on the policy card.</li>
        <li>Two ACT policies from the talks: cutting 43 departments to 19, and a referendum on the Māori seats.</li>
        <li>Parties that ruled each other out before the election are now harder to win over.</li>
        <li>Your game is saved as you play. Close the page and pick it up again from the start screen.</li>
        <li>You need at least one signed deal to form a government short of a majority. Waiting it out no longer wins.</li>
        <li>A government can no longer promise two opposite policies, such as a new wealth tax and no new taxes.</li>
        <li>Parties backing you on confidence only no longer walk out over a red line. They vote against it instead.</li>
        <li>A party that walks away from you can now sign with the rival bloc.</li>
        <li>Replaying a past game keeps the length of its talks.</li>
        <li>Mark Mitchell is now National's deputy leader.</li>
      </ul>
      <p className="muted small">Prefer the old rules? Pick v1.2 or v1.1 under Rules before you start. Shared links keep the rules they were made with, but use today's policies and costings.</p>
      <button type="button" className="primary" onClick={close}>
        Got it
      </button>
    </section>
  );
}
