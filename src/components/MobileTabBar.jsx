import React from 'react';
import { HomeNavIcon, ProfileNavIcon, ProgressNavIcon } from './Icons.jsx';

export function MobileTabBar({ currentTab, onSelectTab, onPrefetch }) {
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
        onPointerEnter={() => onPrefetch?.('kana')}
        onFocus={() => onPrefetch?.('kana')}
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
        onPointerEnter={() => onPrefetch?.('progress')}
        onFocus={() => onPrefetch?.('progress')}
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
        onPointerEnter={() => onPrefetch?.('about')}
        onFocus={() => onPrefetch?.('about')}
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
