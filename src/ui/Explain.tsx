import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

/** Short MMP and game explainers, opened from a "?" next to the term. */
export const EXPLAINERS = {
  threshold:
    'Under MMP a party gets list seats only if it wins at least 5% of the party vote or at least one electorate seat. Votes for parties below the threshold are not counted when seats are shared out.',
  'sainte-lague':
    'The 120 seats are shared in proportion to party votes using the Sainte-Laguë method: each party\'s votes are divided by 1, 3, 5, 7 and so on, and the largest results win seats.',
  overhang:
    'If a party wins more electorates than its party vote entitles it to, it keeps the extra seats. Parliament grows above 120 until the next election, and the number needed for a majority rises with it.',
  majority:
    'A government needs the confidence of more than half of Parliament. With 120 seats that is 61. Overhang seats raise the total and the majority.',
  coalition:
    'A coalition partner joins cabinet and shares collective responsibility for government decisions. It counts fully towards stability in the game.',
  'confidence-supply':
    'A confidence and supply partner promises to back the government on confidence votes and the Budget, and decides other votes case by case. It asks less of you, and the policies it backs count for less. Since v1.2 it votes against a policy of yours it cannot accept rather than walking out, and each side\'s voters weigh the other\'s policies at half.',
  abstain:
    'A party can agree to abstain on confidence votes instead of backing the government. Its seats then count for neither side, so you need fewer votes for a majority (with 122 seats and 12 abstaining, 56 of the remaining 110). It asks for at most two policies and no cabinet roles, so it is the easiest deal for its voters to accept, but your policies that pass only with its abstention count for half in your score, and it adds nothing to stability. Not in the v1.1 rules.',
  'who-votes':
    'Each age group and sex votes a bit differently: in recent polls women under 50 lean to the Greens and Labour, and men over 50 to National and ACT. The game splits the chosen poll across these groups so they add back up to it exactly, then shows what changes if more people enrol or vote. Extra voters vote like others their age and sex unless you choose otherwise. Electorate seats are kept as in the scenario, so a party can gain list seats but not electorates. It is a what-if, not a forecast.',
  ratification:
    'Each party approves a deal its own way. Some leaders decide on the spot; others need caucus, a board or a members\' vote, which takes time and can fail if too much was given up.',
  'bottom-line':
    'A bottom line is a policy a party has said, or strongly signalled, it must have in any deal. A red line is a policy from someone else that a party cannot accept.',
  budget:
    'Every deal changes the forecast operating balance, measured from Treasury\'s pre-election forecast (a $4.0bn surplus in 2028/29). The Budget tab shows four years, revenue against spending, and who and what drives the change. Figures are the party\'s own costing where one was reported, and rough game estimates otherwise. Some parties judge the budget as well as the policies: fiscal hawks reject deals that dig the deficit too deep, and others reject deep cuts to services.',
  mood:
    'Your own voters judge the deal: how many of your policies made it, what you gave up, who you went into government with, and the budget. Below 35 they revolt, and it shows in your score.',
  rival:
    'The other big party is building its own majority at the same time, starting on day 3 and making one offer a day to whoever fits it best (a big offer takes it two days, as it does you). Its deals go through each party\'s own sign-off, just like yours. If its bloc reaches a majority first, you lose. You can try to win its partners back: breaking a signed deal takes a clearly better offer, less so while it is still signing off or unhappy there.',
  pressure:
    'Pressure rises each day and jumps when either bloc gets close to a majority. Under pressure, parties settle for less, and pre-election promises about who they would not work with soften. Kingmaker parties feel it less.',
  score:
    'Your score is 60% policies won (weighted by how much your party cares about each, with bottom lines counting double and compromises for less), 30% voter mood and 10% stability. Unsettled partners lower stability. You only score if you form a government.',
  cabinet:
    'Partners expect cabinet roles in line with their seats. A major partner, with about a quarter of the government\'s seats or more, wants close to its share and a senior role such as Deputy Prime Minister or Finance. A minor partner settles for less. Giving away far more than a fair share upsets your own voters.',
  compromise:
    'Some bottom lines can bend. Fixed ones never do. Firm ones accept a scaled-back version late in talks or for a strong offer; soft ones accept it readily. A compromise keeps about 60% of the policy\'s value and part of its budget effect. Compromise versions are written for the game, not proposed by any party. Some bottom lines are an either-or: the party needs one of two of its policies, not both, and will ask for the one that suits you best.',
  reopen:
    'You can reopen one deal per party to change it. It costs trust and a little voter mood, and the partner usually wants something in return. The changed deal goes through sign-off again; if it fails, the old deal stands. If a new deal includes something a partner already in government hates, that partner asks to renegotiate for free, and if it crosses a red line you have two days to fix it before it leaves. A partner that finds its signed deal thin may also reach out once to ask for a change; a strong deal rarely prompts this.',
  time:
    'Talks take time in proportion to what is on the table. A small offer or change, of three items or fewer, takes no time, and you can make two of those a day. A typical offer uses a day, and one with twelve or more policies and roles takes two days.',
  leverage:
    'A party courted by both blocs, whose seats could decide the majority, holds out for more. When it stops being needed, or the side it prefers falls behind, it lowers its demands. Some parties, such as NZ First, hold out longer than others. Parties far to the left or right have only one natural side: they gain no bargaining power from the other bloc, are marked "Unlikely partner" when you are on the other side, and take more convincing to cross over.',
  rules:
    'Each game keeps the rules it started with, so shared links replay the same way. v1.2 adds: parties guard their own voters\' mood, small parties soften their bottom lines as talks go on, select committee and members\' bill commitments, agree to disagree, case-by-case confidence and supply, and optional leadership challenges. v1.3 keeps all of that and fixes loopholes: you need at least one signed deal to govern short of a majority (and such a government scores at most 60), a government cannot promise two opposite policies, two versions of the same idea are budgeted once, support partners no longer walk out over a red line, a coalition partner wants at least one cabinet role, and parties you fall out with can join the rival. v1.1 plays as the game did before v1.2.',
  ease:
    'Hardest plays the normal rules. Each step up lowers the bar for other parties to accept your offers (by 0.05 on the game\'s 0 to 1 deal scale), raises their starting trust in you by 4, and gives you one more day before the rival bloc starts making offers. The rival bloc itself negotiates as normal. Your result, history and shared links show the ease you played at, and today\'s challenge is always played on Hardest.',
  'special-votes':
    'On election night about one vote in five is still to come: special votes cast overseas, outside your electorate or by people who enrolled late. They are counted over the next three weeks. In 2017, 2020 and 2023 they moved National down by about 1 to 1.5 points and Labour, the Greens and Te Pāti Māori up slightly, and they changed the winner in a few close electorates. This setting applies a shift like those (a random amount around the average) and re-rolls the closest seats. It is a what-if, not a forecast.',
  leadership:
    'With this on, voters below 35 at the end of a day unsettle your caucus (from day 4, once you have a deal). If mood is still below 35 two days later, or falls below 20, the caucus votes: 3% chance of losing for each point below 35, at most 85%. Losing ends the game. Surviving lifts mood by 5 and buys five quiet days. A leader who forms a government their voters revolt against also faces a vote before being sworn in.',
  commitments:
    'Instead of putting a policy in the agreement, you can agree to send it to a select committee inquiry (worth 25% of the policy) or to back it as a members\' bill (15%). Nothing is enacted or funded, so the budget is unchanged, and the side backing it pays only that share of the usual cost. They never meet a bottom line, red lines still count, and a deal can hold at most three. A game simplification of how Parliament works.',
  'agree-to-disagree':
    'From the middle of talks, a deal can set aside one policy, from either side. It stays out of the programme, and a partner bottom line set aside this way counts as met. Each side\'s voters still feel half the usual hit for a dropped policy. Real coalition agreements have used "agree to disagree" provisions; this is a simplification.',
  firmness:
    'Every party starts talks fully firm on its bottom lines. Parties with 8 to 12 seats soften to 90% by the deadline, and those with 7 or fewer to 80%, half as fast if they like to hold out. A less firm party takes a compromise sooner, and late on may sign without a bottom line if the rest of the offer is strong. Not in the v1.1 rules.',
  'their-voters':
    'Since the v1.2 rules, each party judges a deal by its own voters\' mood, worked out the same way as yours. A party will not sign a deal that leaves its voters below 45: it asks for the change that would lift their mood most. Thin deals are also likelier to be voted down at sign-off.',
} as const;
export type ExplainTopic = keyof typeof EXPLAINERS;

/** A "?" that opens a short note. It closes on Escape, a second tap, or a tap anywhere else. */
export function Explain({ topic, label }: { topic: ExplainTopic; label?: string }) {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const root = useRef<HTMLSpanElement>(null);
  const note = useRef<HTMLSpanElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Nudge the note sideways so it never runs off a narrow screen.
  useLayoutEffect(() => {
    if (!open || !note.current) return setShift(0);
    const { left, right } = note.current.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    setShift(left < 8 ? 8 - left : right > width - 8 ? width - 8 - right : 0);
  }, [open]);

  return (
    <span className={`explain ${open ? 'open' : ''}`} ref={root}>
      <button
        type="button"
        aria-label={`Explain ${label ?? topic}`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={(e) => {
          // Inside a label or a summary, the tap is for this note only.
          e.preventDefault();
          setOpen(!open);
        }}
      >
        ?
      </button>
      {open && (
        <span className="explain-note" id={id} role="note" ref={note} style={{ marginLeft: shift }}>
          {EXPLAINERS[topic]}
        </span>
      )}
    </span>
  );
}
