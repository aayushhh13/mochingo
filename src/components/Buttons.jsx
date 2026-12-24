import React from 'react';

/* The one back button used on every page: a pill with a round arrow */
export function BackButton({ children = 'Back', className = '', ...rest }) {
  return (
    <button type="button" className={`back-btn ${className}`.trim()} {...rest}>
      <i aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.500 6l-6 6 6 6" />
        </svg>
      </i>
      {children}
    </button>
  );
}

/* What a button says while it works: three hopping mochi */
export function Busy({ children = 'One moment' }) {
  return (
    <span className="busy">
      {children}
      <span className="busy-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </span>
  );
}

export function GoArrow() {
  return (
    <svg className="go-arrow" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
