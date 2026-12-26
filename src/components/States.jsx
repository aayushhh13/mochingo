import React, { Component, useEffect, useState, useSyncExternalStore } from 'react';
import { crash } from '../utils/report.js';
import { storageBlocked } from '../utils/storage.js';
import { MochiFace, MochiSymbol } from './Icons.jsx';

/* Pages and messages for when there is nothing to show, or something went wrong. */

/* Mochi, a title, a sentence and what to do next */
export function StateMessage({ mood, title, text, children, className = '', ...rest }) {
  return (
    <section className={`state ${className}`.trim()} {...rest}>
      <MochiFace mood={mood} />
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="state-acts">{children}</div>
    </section>
  );
}

/* The same, small enough for a card */
export function EmptyRow({ mood, children, action, onAction }) {
  return (
    <div className="state-row">
      <MochiFace mood={mood} />
      <div>
        <p>{children}</p>
        {action && (
          <button className="state-link" onClick={onAction}>
            {action}
          </button>
        )}
      </div>
    </div>
  );
}

const reload = () => window.location.reload();
const goHome = () => {
  window.location.hash = '';
};

/* Something failed. kind: 'load' (files did not arrive) or 'crash' (a bug) */
export function Trouble({ kind = 'load', name = 'This page', plural = false, onHome = goHome }) {
  const [offline, setOffline] = useState(() => kind === 'load' && navigator.onLine === false);

  useEffect(() => {
    if (kind !== 'load') return;
    const down = () => setOffline(true);
    window.addEventListener('offline', down);
    // The page comes back by itself once there is a connection
    if (offline) window.addEventListener('online', reload);
    return () => {
      window.removeEventListener('offline', down);
      window.removeEventListener('online', reload);
    };
  }, [kind, offline]);

  const [title, text, label] =
    kind === 'crash'
      ? ['Something broke on this page', 'That’s our fault, not yours. Reloading usually fixes it, and your saved progress is safe.', 'Reload the page']
      : offline
        ? ['You’re offline', `${name} ${plural ? 'need' : 'needs'} a connection the first time. It will open by itself when you’re back online.`, 'Try again']
        : [`${name} didn’t load`, 'Your connection may have dropped. Your saved progress is safe.', 'Try again'];

  return (
    <StateMessage mood="sad" title={title} text={text} className="state-page" role="alert">
      <button className="d-btn" onClick={reload}>
        {label}
      </button>
      <button className="state-link" onClick={onHome}>
        Back to Home
      </button>
    </StateMessage>
  );
}

/* The last safety net: without it, a bug in the app shell leaves an empty screen */
export class AppGuard extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error(error);
    crash(error, 'app');
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <>
        <MochiSymbol />
        <main className="app">
          <Trouble
            kind="crash"
            onHome={() => {
              window.location.hash = '';
              window.location.reload();
            }}
          />
        </main>
      </>
    );
  }
}

/* Shown once when the browser does not let Mochingo save */
export function SaveNotice() {
  const blocked = useSyncExternalStore(storageBlocked.subscribe, storageBlocked.get, storageBlocked.get);
  const [closed, setClosed] = useState(false);
  if (!blocked || closed) return null;
  return (
    <aside className="save-warn" role="alert">
      <MochiFace mood="sad" />
      <div>
        <b>Your progress isn’t being saved</b>
        <span>This browser is blocking storage, or it is full. Private windows often do this. You can still practise.</span>
      </div>
      <button className="state-link" onClick={() => setClosed(true)}>
        Got it
      </button>
    </aside>
  );
}

/* 404: a station sign for a stop that is not on the map */
export function NotFound({ onHome, onRoadmap }) {
  useEffect(() => {
    const before = document.title;
    document.title = 'Page not found – Mochingo';
    return () => {
      document.title = before;
    };
  }, []);
  return (
    <main className="nf">
      <div className="nf-logo">
        <MochiFace />
        <span className="jp">Mochingo</span>
      </div>
      <div className="nf-text">
        <h1>This page doesn’t exist</h1>
        <p>The link may be old, or typed wrong.</p>
        <button className="d-btn" onClick={onHome}>
          Back to Home
        </button>
      </div>
      <div className="nf-scene">
        <div className="nf-board">
          <div className="nf-name">
            <b className="jp" lang="ja">
              まいご
            </b>
            <span>Maigo, “lost”</span>
          </div>
          <div className="nf-band" aria-hidden="true">
            <i />
          </div>
          <div className="nf-ends">
            <button onClick={onHome}>
              ← Home
              <small className="jp" lang="ja">
                ホーム
              </small>
            </button>
            <button onClick={onRoadmap}>
              Roadmap →
              <small className="jp" lang="ja">
                ちず
              </small>
            </button>
          </div>
        </div>
        <div className="nf-mochi">
          <MochiFace mood="sad" />
        </div>
        <div className="nf-floor" aria-hidden="true" />
      </div>
    </main>
  );
}
