import React from 'react';
import { HomeNavIcon, MockNavIcon, ProgressNavIcon, QuizNavIcon } from './Icons.jsx';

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
        data-tab="quiz"
        aria-label="Mochi Quiz, coming soon"
        aria-current={currentTab === 'quiz' ? 'page' : undefined}
        onClick={(e) => {
          e.stopPropagation();
          onSelectTab('quiz');
        }}
      >
        <QuizNavIcon />
        <span>Mochi Quiz</span>
      </button>
      <button
        data-tab="mock"
        aria-label="Mock tests, available on desktop"
        aria-current={currentTab === 'mock' ? 'page' : undefined}
        onClick={(e) => {
          e.stopPropagation();
          onSelectTab('mock');
        }}
      >
        <MockNavIcon />
        <span>Mock Tests</span>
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
    </nav>
  );
}
