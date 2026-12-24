import { ResultSummary } from './ResultSummary';
import { useEffect, useLayoutEffect, useState } from 'react';
import type { SeatResult } from '../engine/seats';
import { Disclaimer, DisclaimerFooter } from './Disclaimer';
import { SetupScreen } from './SetupScreen';
import { GameScreen } from './GameScreen';
import { About } from './About';
import { parseChallenge, type Challenge } from './share';
import { APP_VERSION } from '../version';
import { WhatsNew } from './WhatsNew';
import { clearSavedGame, loadSavedGame, type SavedGame } from './savedGame';
import { PARTY_BY_ID } from '../data/parties';

export interface GameSetup extends Required<Omit<Challenge, 'daily' | 'replay'>> {
  daily: boolean;
  result: SeatResult;
  scenarioLabel: string;
  /** When play started, which identifies the game in the history. */
  startedAt: number;
}

interface Playing {
  setup: GameSetup;
  /** The saved game to carry on from, if any. */
  resume?: SavedGame;
}

export function App() {
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [saved, setSaved] = useState<SavedGame | null>(loadSavedGame);
  const [challenge, setChallenge] = useState<Challenge | null>(() => parseChallenge(location.hash));
  const [about, setAbout] = useState(() => location.hash === '#about');

  useEffect(() => {
    const onHash = () => {
      setAbout(location.hash === '#about');
      const c = parseChallenge(location.hash);
      if (c) {
        // A game in progress is saved as it is played, so it waits on the start screen.
        setSaved(loadSavedGame());
        setChallenge(c);
        setPlaying(null);
      }
    };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  // Each new screen starts at its top.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [playing, about, challenge]);

  const openAbout = (open: boolean) => {
    setAbout(open);
    history.replaceState(null, '', open ? '#about' : location.pathname);
  };

  const start = (setup: GameSetup) => {
    if (saved && !confirm(`Start a new game? It replaces your saved game (${describe(saved)}).`)) return;
    setSaved(null);
    setPlaying({ setup });
  };

  return (
    <div className="app">
      <Disclaimer />
      <header className="app-header">
        <div>
          <h1>
            FormaGovt <span className="version-badge">v{APP_VERSION}</span>
          </h1>
          <p className="tagline">Form a New Zealand government after the election.</p>
        </div>
        <button type="button" className="link" onClick={() => openAbout(!about)}>
          {about ? 'Back' : 'About and how to play'}
        </button>
      </header>
      {about && <About onClose={() => openAbout(false)} />}
      {/* The game stays mounted under the About page so nothing is lost. */}
      <div hidden={about}>
        {playing ? (
          <GameScreen
            key={playing.setup.startedAt}
            setup={playing.setup}
            resume={playing.resume}
            onQuit={() => {
              setPlaying(null);
              setSaved(loadSavedGame());
              setChallenge(null);
              if (location.hash.startsWith('#play')) history.replaceState(null, '', location.pathname);
            }}
            onRematch={() => {
              const { scenarioId, variance, seed, playerId, days, rules, challenges, turnout, ease } = playing.setup;
              setChallenge({ scenarioId, variance, seed, playerId, days, rules, challenges, turnout, ease, replay: true });
              setPlaying(null);
            }}
          />
        ) : (
          <>
            {saved && (
              <section className="panel resume" aria-label="Game in progress">
                <h2>Game in progress</h2>
                <p>{describe(saved)}.</p>
                <div className="row-buttons">
                  <button type="button" className="primary" onClick={() => setPlaying({ setup: saved.setup, resume: saved })}>
                    Resume game
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirm('Delete this game in progress?')) return;
                      clearSavedGame();
                      setSaved(null);
                    }}
                  >
                    Delete it
                  </button>
                </div>
              </section>
            )}
            <ResultSummary />
            <WhatsNew />
            <SetupScreen key={JSON.stringify(challenge)} initial={challenge} onStart={start} onReplay={setChallenge} />
          </>
        )}
      </div>
      <DisclaimerFooter />
    </div>
  );
}

/** "Day 5 of 21, playing as Labour, 2026 official result". */
function describe({ game, setup }: SavedGame): string {
  return `Day ${Math.min(game.day, game.days)} of ${game.days}, playing as ${PARTY_BY_ID[game.playerId]!.name}, ${setup.scenarioLabel}`;
}
