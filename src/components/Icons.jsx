import React from 'react';

export function MochiSymbol() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <symbol id="mochi" viewBox="150 295 800 610">
        <ellipse cx="512" cy="865" rx="300" ry="36" fill="#4A2312" opacity=".18" />
        <path
          d="M512 330C700 330 830 500 836 665C842 810 740 860 512 860S182 810 188 665C194 500 324 330 512 330Z"
          fill="#FFF8EE"
          stroke="#4A2312"
          strokeWidth="22"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="M262 462Q512 400 762 462L784 522Q512 462 240 522Z"
          fill="#fff"
          stroke="#4A2312"
          strokeWidth="16"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle cx="512" cy="465" r="27" fill="#E8432E" />
        <path
          d="M770 485L905 430L880 495L920 540L778 515Z"
          fill="#fff"
          stroke="#4A2312"
          strokeWidth="16"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <ellipse cx="400" cy="610" rx="36" ry="47" fill="#4A2312" />
        <circle cx="413" cy="592" r="14" fill="#fff" />
        <circle cx="389" cy="628" r="6" fill="#fff" />
        <ellipse cx="624" cy="610" rx="36" ry="47" fill="#4A2312" />
        <circle cx="637" cy="592" r="14" fill="#fff" />
        <circle cx="613" cy="628" r="6" fill="#fff" />
        <path
          d="M355 545L440 562M669 545L584 562"
          fill="none"
          stroke="#4A2312"
          strokeWidth="18"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <ellipse cx="305" cy="690" rx="50" ry="28" fill="#FF9D8F" />
        <ellipse cx="719" cy="690" rx="50" ry="28" fill="#FF9D8F" />
        <path
          d="M455 678Q512 686 569 678C562 768 462 768 455 678Z"
          fill="#E8506E"
          stroke="#4A2312"
          strokeWidth="16"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </symbol>
    </svg>
  );
}

export function MochiUse() {
  return (
    <svg viewBox="0 0 800 610" aria-hidden="true">
      <use href="#mochi" width="800" height="610" />
    </svg>
  );
}

export function ThemeIcons() {
  return (
    <>
      <svg
        className="t-sun"
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg
        className="t-moon"
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    </>
  );
}

export function SpeakerIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

export function MenuGridIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </svg>
  );
}

export function SettingsGearIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

export function FinishFlagIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 21V4" />
      <path d="M5 4h12l-2 4 2 4H5" />
    </svg>
  );
}

export function ChevronLeftIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

export function ChevronRightIcon({ size = 22, strokeWidth = 2.6, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

export function RetryIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export function CheckIcon({ size = 18, strokeWidth = 3 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

export function CloseIcon({ size = 26, strokeWidth = 3.4 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function ArrowRightIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function HomeNavIcon({ size = 26 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5.5 10v9.5a1 1 0 0 0 1 1H10v-5h4v5h3.5a1 1 0 0 0 1-1V10" />
    </svg>
  );
}

export function ProgressNavIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 20V10" />
      <path d="M10 20V4" />
      <path d="M16 20v-7" />
      <path d="M22 20H2" />
    </svg>
  );
}

export function QuizNavIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1.9-1.1 1.8" />
      <circle cx="12" cy="17" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function MockNavIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="3.5" width="14" height="17" rx="2.5" />
      <path d="M8.5 9h7" />
      <path d="M8.5 13h7" />
      <path d="M8.5 17h4" />
    </svg>
  );
}

export function ProfileNavIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.2-4 4.4-6 8-6s6.8 2 8 6" />
    </svg>
  );
}

export function FlameIcon({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        className="fl-out"
        d="M12 2C13 6 18 8 18 14a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 2 2 1 0-3 0-5 1-7Z"
        fill="#E8742A"
      />
      <path className="fl-in" d="M12 12c.5 2 3 3 3 5a3 3 0 0 1-6 0c0-1.5 2-2 3-5Z" fill="#F7C873" />
    </svg>
  );
}

/* Mochi with other faces, for empty and error pages. MochiUse is the normal, happy one. */
const MOOD_FACES = {
  sad: (
    <>
      <ellipse cx="400" cy="618" rx="36" ry="47" fill="#4A2312" />
      <circle cx="413" cy="592" r="14" fill="#fff" />
      <circle cx="389" cy="628" r="6" fill="#fff" />
      <ellipse cx="624" cy="618" rx="36" ry="47" fill="#4A2312" />
      <circle cx="637" cy="592" r="14" fill="#fff" />
      <circle cx="613" cy="628" r="6" fill="#fff" />
      <path d="M352 562L436 536M672 562L588 536M466 726Q512 690 558 726" fill="none" strokeWidth="18" />
    </>
  ),
  rest: (
    <path
      d="M358 612Q400 648 442 612M582 612Q624 648 666 612M474 694Q512 726 550 694"
      fill="none"
      strokeWidth="19"
    />
  ),
};

export function MochiFace({ mood }) {
  if (!MOOD_FACES[mood]) return <MochiUse />;
  return (
    <svg viewBox="150 295 800 610" aria-hidden="true">
      <ellipse cx="512" cy="865" rx="300" ry="36" fill="#4A2312" opacity=".18" />
      <g stroke="#4A2312" strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M512 330C700 330 830 500 836 665C842 810 740 860 512 860S182 810 188 665C194 500 324 330 512 330Z"
          fill="#FFF8EE"
          strokeWidth="22"
        />
        <path d="M262 462Q512 400 762 462L784 522Q512 462 240 522Z" fill="#fff" strokeWidth="16" />
        <path d="M770 485L905 430L880 495L920 540L778 515Z" fill="#fff" strokeWidth="16" />
      </g>
      <circle cx="512" cy="465" r="27" fill="#E8432E" />
      <g stroke="#4A2312" strokeWidth="0" strokeLinejoin="round" strokeLinecap="round">
        {MOOD_FACES[mood]}
      </g>
      <ellipse cx="305" cy="690" rx="50" ry="28" fill="#FF9D8F" />
      <ellipse cx="719" cy="690" rx="50" ry="28" fill="#FF9D8F" />
    </svg>
  );
}
