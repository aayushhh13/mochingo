import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DeskNavIcon } from './DeskHub.jsx';
import { HomeNavIcon } from './Icons.jsx';

function isKeyboardFocus(el) {
  try {
    return Boolean(el && el.matches(':focus-visible'));
  } catch {
    return false;
  }
}

const MORE_ITEMS = [
  {
    tab: 'progress',
    title: 'Ranked Progress',
    sub: 'Mochi Bash, Mochi Quiz and Mock Tests',
    bg: '#F7D9D9',
    fg: '#B03A3A',
    icon: (
      <>
        <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
        <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v3M8 20h8M10 17h4" />
      </>
    ),
  },
];

export function MobileTabBar({ currentTab, onSelectTab, onPrefetch }) {
  const [open, setOpen] = useState(false);
  const moreRef = useRef(null);
  const menuRef = useRef(null);

  const prefetchHandlers = (tab) => ({
    onPointerEnter: (e) => {
      if (e.pointerType === 'mouse') onPrefetch?.(tab);
    },
    onFocus: (e) => {
      if (isKeyboardFocus(e.currentTarget)) onPrefetch?.(tab);
    },
  });

  const close = useCallback((refocus) => {
    setOpen(false);
    if (refocus) moreRef.current?.focus({ preventScroll: true });
  }, []);

  // Close whenever the page changes
  useEffect(() => {
    setOpen(false);
  }, [currentTab]);

  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => {
      menuRef.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
    }, 180);
    const onKey = (e) => {
      if (e.key === 'Escape') close(true);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  const onMenuKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const items = [...menuRef.current.querySelectorAll('[role="menuitem"]')];
    const i = items.indexOf(document.activeElement);
    e.preventDefault();
    const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next].focus();
  };

  const moreActive = MORE_ITEMS.some((m) => m.tab === currentTab);

  return (
    <>
      <div className={`tb-scrim${open ? ' on' : ''}`} onClick={() => close(false)} aria-hidden="true" />
      <nav className={`tabbar${open ? ' more-open' : ''}`} id="tabbar" aria-label="Main">
        <button
          data-tab="home"
          aria-label="Home"
          aria-current={currentTab === 'home' ? 'page' : undefined}
          onClick={(e) => {
            e.stopPropagation();
            onSelectTab('home');
          }}
        >
          <HomeNavIcon />
          <span>Home</span>
        </button>
        <button
          data-tab="roadmap"
          aria-label="Roadmap"
          aria-current={currentTab === 'roadmap' ? 'page' : undefined}
          {...prefetchHandlers('roadmap')}
          onClick={(e) => {
            e.stopPropagation();
            onSelectTab('roadmap');
          }}
        >
          <span className="tb-map" aria-hidden="true">
            <DeskNavIcon name="roadmap" />
          </span>
          <span>Roadmap</span>
        </button>
        <button
          className="tb-jlpt"
          data-tab="jlpt"
          aria-label="JLPT Practice Hub"
          aria-current={currentTab === 'jlpt' ? 'page' : undefined}
          onClick={(e) => {
            e.stopPropagation();
            onSelectTab('jlpt');
          }}
        >
          <span className="tb-face" aria-hidden="true">
            <DeskNavIcon name="jlpt" />
          </span>
          <span>JLPT</span>
        </button>
        <button
          data-tab="kana"
          aria-label="Kana Bash, hiragana and katakana practice"
          aria-current={currentTab === 'kana' ? 'page' : undefined}
          {...prefetchHandlers('kana')}
          onClick={(e) => {
            e.stopPropagation();
            onSelectTab('kana');
          }}
        >
          <b className="jp" aria-hidden="true">
            あ
          </b>
          <span>Kana</span>
        </button>
        <button
          ref={moreRef}
          className="tb-more"
          data-tab="more"
          aria-label="More"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls="tbMenu"
          aria-current={moreActive ? 'page' : undefined}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((o) => !o);
          }}
        >
          <span className="tb-dots" aria-hidden="true">
            <i></i>
            <i></i>
            <i></i>
          </span>
          <span>More</span>
        </button>

        <div className="tb-menu" id="tbMenu" role="menu" aria-label="More" ref={menuRef} onKeyDown={onMenuKey}>
          {MORE_ITEMS.map((m, i) => (
            <button
              key={m.tab}
              className="tb-mi"
              role="menuitem"
              tabIndex={open ? 0 : -1}
              style={{ '--i': i }}
              aria-current={currentTab === m.tab ? 'page' : undefined}
              {...prefetchHandlers(m.tab)}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                onSelectTab(m.tab);
              }}
            >
              <span className="ic" style={{ background: m.bg }}>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={m.fg}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {m.icon}
                </svg>
              </span>
              <span>
                <b>{m.title}</b>
                <small>{m.sub}</small>
              </span>
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}
