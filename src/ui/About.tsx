import { PARTIES } from '../data/parties';
import { POLLS, RESULTS_2026 } from '../data/scenarios';
import { BASELINE } from '../engine/budget';
import { DISCLAIMER } from './Disclaimer';
import { VERSION_LABEL } from '../version';

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** What the game is, how to play and share it, and where its data comes from. */
export function About({ onClose }: { onClose: () => void }) {
  const policySources = [...new Set(PARTIES.flatMap((p) => p.policies.map((pol) => pol.sourceUrl)))];
  const costingSources = [
    ...new Set(PARTIES.flatMap((p) => p.policies.map((pol) => pol.fiscalSourceUrl).filter((u): u is string => !!u))),
  ];
  return (
    <section className="panel about">
      <h2>About FormaGovt</h2>
      <p>{DISCLAIMER}</p>

      <h3>Your first game</h3>
      <ol>
        <li>Keep the 2026 official result and leave variance off, or pick another result to play.</li>
        <li>Pick a party. The badge shows how hard test plays found it on that result. If none is easy, move the Ease slider up for your first game.</li>
        <li>
          Open talks with the party closest to you (highest % match). Include their bottom lines (🔒), ask them to back
          a few of your policies, and send. A typical offer uses one of your 21 days (10 in a short game). Small ones take no time.
        </li>
        <li>Read the reply. A counter-offer is filled in for you. A red line means take that policy out.</li>
        <li>Watch the rival bloc: if it reaches a majority first, you lose.</li>
        <li>When a deal is signed, pick how to present it at the press conference.</li>
        <li>Use "Wait for news" to skip quiet days. Your game is saved in this browser as you go.</li>
      </ol>

      <p className="muted small">{VERSION_LABEL}</p>
      <h3>What changed in each version</h3>
      <ul>
        <li>
          <strong>v1.4:</strong> costings from the parties' October fiscal plans, reactions based on what parties have said
          publicly, softer versions of the pre-election rule-outs, and two ACT policies from the talks.
        </li>
        <li>
          <strong>v1.3:</strong> your game is saved as you play and can be resumed. Fairer rules: a signed deal is needed to
          govern short of a majority, a government cannot promise opposites, support partners vote against what they cannot
          accept instead of walking out, and parties you fall out with can join the rival. Also "How they vote" by age and sex.
        </li>
        <li>
          <strong>v1.2:</strong> the real 2026 result, the Ease setting and "Who votes?". Parties guard their own voters, small
          parties soften, and deals can use select committees, members' bills, agree to disagree and abstentions. Optional
          leadership challenges.
        </li>
        <li>
          <strong>v1.1:</strong> the Budget tab, three weeks of talks, fair cabinet shares, bottom lines that can bend,
          reopening deals, and parties that hold out when both blocs court them.
        </li>
      </ul>
      <p>Tips appear above the talks during play. You can hide them and bring them back at any time.</p>

      <h3>How the score works</h3>
      <p>
        You only score if you form a government. The score is 60% the policies you won (weighted by how much your party
        cares about each, with bottom lines counting double and compromises for less; confidence and supply backing counts
        for less), 30% your own voters' mood, and 10% stability. Dropping your own bottom lines and flagships costs voter
        mood, more so when you give up several.
      </p>

      <h3>Sharing</h3>
      <ul>
        <li>Share the page address to send someone the game.</li>
        <li>
          On the results screen, "Challenge a friend" sends a link with the same election result and party, so you can
          compare scores. On a phone it opens the share sheet; on a computer it copies the link.
        </li>
        <li>"Save result image" downloads a picture of your result, with the disclaimer on it.</li>
        <li>Your past games stay in this browser. Use Export and Import on the start screen to move them.</li>
        <li>"Play today's challenge" gives everyone in New Zealand the same result and party for the day, so you can compare.</li>
      </ul>

      <h3>Ground rules</h3>
      <ul>
        <li>The game takes no side and never asks how you will vote.</li>
        <li>Talks replies come from each party's "negotiating team" and are written by the game, not quoted.</li>
        <li>Only party leaders and a few key figures are named; other MPs are role titles.</li>
        <li>No party logos are used, and no party has endorsed the game.</li>
        <li>The game was switched off on election day, 7 November 2026.</li>
        <li>The 2017 scenario is a what-if: real 2017 seats played with today's parties and policies.</li>
      </ul>

      <h3>Where the data comes from</h3>
      <ul>
        <li>
          Seats: the official 2026 result (
          <a href={RESULTS_2026.official.officialUrl} target="_blank" rel="noreferrer">
            Electoral Commission
          </a>
          ), the election-night count, the {POLLS.length} most recent public polls (
          {[...new Set(POLLS.map((p) => p.pollster))].join(', ')}) or the official 2023 and 2017 results, shared out with MMP rules.
        </li>
        <li>
          Budget: {BASELINE.label}, a ${(BASELINE.balanceNZDm / 1000).toFixed(1)}bn surplus.{' '}
          <a href={BASELINE.sourceUrl} target="_blank" rel="noreferrer">
            Source
          </a>
        </li>
        <li>
          Policy costings: party figures where one was reported (
          {costingSources.map((u, i) => (
            <span key={u}>
              {i > 0 && ', '}
              <a href={u} target="_blank" rel="noreferrer">
                {hostOf(u)}
              </a>
            </span>
          ))}
          ); everything else is a rough game estimate and labelled as one.
        </li>
        <li>
          Policies:{' '}
          {policySources.map((u, i) => (
            <span key={u}>
              {i > 0 && ', '}
              <a href={u} target="_blank" rel="noreferrer">
                {hostOf(u)}
              </a>
            </span>
          ))}
          . Bottom lines and priorities are set by the game from party messaging. Where a party has
          said what it thinks of another party's policy, the policy card links to it; other reactions are the game's estimate.
        </li>
      </ul>
      <button type="button" className="primary" onClick={onClose}>
        Back to the game
      </button>
    </section>
  );
}
