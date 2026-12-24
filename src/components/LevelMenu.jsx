import React, { useEffect, useId, useRef, useState } from 'react';
import { LEVEL_CHOICES, levelLabel, setLevel, useLevel } from '../utils/level.js';
import { CheckIcon } from './Icons.jsx';

/* The JLPT level drop-down. Everything in JLPT practice follows it. */
export function LevelMenu({ label = 'Level', className = '' }) {
  const level = useLevel();
  const id = useId();
  const box = useRef(null);
  const btn = useRef(null);
  const list = useRef(null);
  const [open, setOpen] = useState(false);

  const options = () => [...list.current.querySelectorAll('[role="option"]')];

  useEffect(() => {
    if (!open) return;
    list.current.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
    const away = (e) => {
      if (!box.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const close = () => {
    setOpen(false);
    btn.current?.focus({ preventScroll: true });
  };
  const pick = (c) => {
    if (c.soon) return;
    setLevel(c.v);
    close();
  };

  const onKeyDown = (e) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    // Home listens for number keys and Enter, so keys pressed in the menu stay here
    e.stopPropagation();
    const all = options();
    const i = all.indexOf(document.activeElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      all[Math.max(0, Math.min(all.length - 1, to))].focus({ preventScroll: true });
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div className={`lv-menu ${className}`.trim()} ref={box} onKeyDown={onKeyDown} onClick={(e) => e.stopPropagation()}>
      <button
        ref={btn}
        className="lv-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{label}</span>
        <b>{levelLabel(level)}</b>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 9l7 7 7-7" />
        </svg>
      </button>
      {open && (
        <div className="lv-list" id={id} role="listbox" aria-label="JLPT level" ref={list}>
          {LEVEL_CHOICES.map((c) => (
            <button
              key={c.v}
              role="option"
              aria-selected={c.v === level}
              aria-disabled={c.soon || undefined}
              tabIndex={-1}
              onClick={() => pick(c)}
            >
              <b>{c.label}</b>
              <span>{c.note}</span>
              {c.v === level && <CheckIcon />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
