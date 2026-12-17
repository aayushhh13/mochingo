import React, { useMemo } from 'react';

function createPetalStyles(count) {
  return Array.from({ length: count }, () => ({
    '--x': `${Math.round(Math.random() * 100)}%`,
    '--s': `${9 + Math.round(Math.random() * 8)}px`,
    '--d': `${16 + Math.round(Math.random() * 14)}s`,
    '--dl': `${-Math.round(Math.random() * 28)}s`,
    '--dx': `${(Math.random() * 160 - 80).toFixed(0)}px`,
  }));
}

export function Petals({ id, className, count, hidden = false }) {
  const styles = useMemo(() => createPetalStyles(count), [count]);
  return (
    <div className={className} id={id} aria-hidden="true" hidden={hidden}>
      {styles.map((style, i) => (
        <span key={i} className="petal" style={style} />
      ))}
    </div>
  );
}
