import React, { Component, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MochiUse } from './Icons.jsx';
import { isLoadError } from '../utils/loadError.js';
import { crash } from '../utils/report.js';
import { Trouble } from './States.jsx';

const SLOW_AFTER = 2000; // ms: after this the bouncing Mochi takes over from the grey shapes

/* Orange screen with a bouncing Mochi. `off` fades it out. */
export function MochiLoader({ title, note, off = false, className = '' }) {
  return (
    <div className={`mochi-load ${off ? 'off' : ''} ${className}`.trim()} role="status" aria-hidden={off}>
      <MochiUse />
      <b className="jp" lang="ja">
        {title}
      </b>
      <span>{note}</span>
    </div>
  );
}

const Bone = ({ w, h, r, className = '' }) => (
  <i className={`bone ${className}`.trim()} style={{ width: w, height: h, borderRadius: r }} />
);
const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i));

const Head = () => (
  <div className="sk-head">
    <Bone w={52} h={52} r={18} />
    <div>
      <Bone w={150} h={22} />
      <Bone w={110} h={13} />
    </div>
    <Bone w={52} h={52} r={18} />
  </div>
);

const Card = ({ lines = 3 }) => (
  <div className="panel sk-card">
    <div className="sk-row">
      <Bone w="42%" h={20} />
      <Bone w="24%" h={14} />
    </div>
    <div className="sk-three">
      {times(3, (i) => (
        <Bone key={i} h={54} r={14} />
      ))}
    </div>
    {times(lines, (i) => (
      <Bone key={i} h={12} />
    ))}
  </div>
);

/* Grey shapes in the same places as the real page */
const SHAPES = {
  progress: () => (
    <>
      <div className="sk-three">
        {times(3, (i) => (
          <Bone key={i} h={86} r={22} />
        ))}
      </div>
      <div className="sk-two">
        {times(2, (i) => (
          <Card key={i} lines={4} />
        ))}
      </div>
      <div className="sk-grid">
        {times(3, (i) => (
          <Card key={i} lines={4} />
        ))}
      </div>
      <div className="panel sk-chart">
        {times(14, (i) => (
          <Bone key={i} h={`${28 + ((i * 37) % 60)}%`} r={8} />
        ))}
      </div>
    </>
  ),
  cards: () => (
    <>
      <Bone h={52} r={20} />
      <Bone h="min(400px, 48vh)" r={34} />
      <div className="sk-two">
        {times(2, (i) => (
          <Bone key={i} h={58} r={20} />
        ))}
      </div>
    </>
  ),
  list: () => <Rows />
};

const Rows = ({ rows = 4 }) => (
  <>
    {times(rows, (i) => (
      <Bone key={i} h={92} r={24} />
    ))}
  </>
);

/* Covers the whole screen, on top of everything but the phone tab bar */
const FullScreenMochi = ({ note }) =>
  createPortal(<MochiLoader title="ちょっと まってね" note={note} className="page" />, document.body);

function useSlow() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SLOW_AFTER);
    return () => clearTimeout(t);
  }, []);
  return slow;
}

/* A whole page that is still loading */
export function PageLoader({ shape = 'list', name }) {
  const slow = useSlow();
  const Shape = SHAPES[shape];
  return (
    <>
      <main className="app sk" aria-busy="true" aria-label={`Loading ${name}`}>
        <Head />
        <Shape />
      </main>
      {slow && <FullScreenMochi note={`Opening ${name}`} />}
    </>
  );
}

/* A list inside a page that is still loading */
export function ListLoader({ name, rows }) {
  const slow = useSlow();
  return (
    <div className="sk sk-list" role="status" aria-label={`Loading ${name}`}>
      <Rows rows={rows} />
      {slow && <FullScreenMochi note={`Loading ${name}`} />}
    </div>
  );
}

/* Shows a message instead of an empty screen when a page cannot load or breaks */
class LoadGuard extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error(error);
    crash(error, 'screen');
  }

  // A page that crashed gets a fresh start the next time it is opened
  componentDidUpdate(prev) {
    if (this.props.active && !prev.active && this.state.error && !isLoadError(this.state.error)) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (!this.props.active) return null;
    return (
      <main className="app">
        <Trouble kind={isLoadError(this.state.error) ? 'load' : 'crash'} />
      </main>
    );
  }
}

/* Wraps a page that loads on demand: grey shapes first, Mochi if it takes long */
export function PageGate({ active, shape, name, fallback, children }) {
  return (
    <LoadGuard active={active}>
      <Suspense fallback={active ? (fallback ?? <PageLoader shape={shape} name={name} />) : null}>
        {children}
      </Suspense>
    </LoadGuard>
  );
}
