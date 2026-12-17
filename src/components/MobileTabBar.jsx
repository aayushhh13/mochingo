import React from 'react';
import { HomeNavIcon, ProfileNavIcon, ProgressNavIcon } from './Icons.jsx';

function isKeyboardFocus(el) {
  try {
    return Boolean(el && el.matches(':focus-visible'));
  } catch {
    return false;
  }
}

export function MobileTabBar({ currentTab, onSelectTab, onPrefetch }) {
  const prefetchHandlers = (tab) => ({
    onPointerEnter: (e) => {
      if (e.pointerType === 'mouse') onPrefetch?.(tab);
    },
    onFocus: (e) => {
      if (isKeyboardFocus(e.currentTarget)) onPrefetch?.(tab);
    },
  });

  return (
    <nav className="tabbar" id="tabbar" aria-label="Main">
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
        <span>Kana Bash</span>
      </button>
      <button
        data-tab="progress"
        aria-label="My progress"
        aria-current={currentTab === 'progress' ? 'page' : undefined}
        {...prefetchHandlers('progress')}
        onClick={(e) => {
          e.stopPropagation();
          onSelectTab('progress');
        }}
      >
        <ProgressNavIcon />
        <span>Progress</span>
      </button>
      <button
        data-tab="about"
        aria-label="Profile and about"
        aria-current={currentTab === 'about' ? 'page' : undefined}
        {...prefetchHandlers('about')}
        onClick={(e) => {
          e.stopPropagation();
          onSelectTab('about');
        }}
      >
        <ProfileNavIcon />
        <span>Profile</span>
      </button>
    </nav>
  );
}
