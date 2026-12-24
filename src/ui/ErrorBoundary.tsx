import { Component, type ReactNode } from 'react';
import { clearSavedGame } from './savedGame';

/** Shows a way back instead of a blank page if something in the game breaks. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="app">
        <section className="panel">
          <h1>Something went wrong</h1>
          <p>Sorry, the game hit a problem it could not recover from. Your past games and achievements are safe.</p>
          <div className="row-buttons">
            <button type="button" className="primary" onClick={() => location.reload()}>
              Reload and carry on
            </button>
            <button
              type="button"
              onClick={() => {
                clearSavedGame();
                location.replace(location.pathname);
              }}
            >
              Drop the game in progress and start again
            </button>
          </div>
        </section>
      </div>
    );
  }
}
