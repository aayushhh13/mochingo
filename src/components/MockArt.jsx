/* Small illustrations for the mock test notices. Drawn for Mochingo, keyed by the
   passage's "art" value. All share one 120x108 canvas and the same ink outline. */
const INK = '#4d2633';
const line = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: 'round', strokeLinecap: 'round' };

const ART = {
  bus: (
    <>
      <rect width="120" height="108" fill="#e6f4fb" />
      <path d="M0 84h120v24H0z" fill="#cfe3c4" />
      <rect x="16" y="32" width="88" height="48" rx="9" fill="#ff9a52" {...line} />
      <path d="M17 62h86" {...line} />
      <path d="M24 40h16v14H24zM46 40h16v14H46zM68 40h16v14H68z" fill="#fffaf0" {...line} />
      <path d="M90 40h13v22H90z" fill="#cdeaf7" {...line} />
      <circle cx="36" cy="81" r="9" fill="#5b3b2e" {...line} />
      <circle cx="84" cy="81" r="9" fill="#5b3b2e" {...line} />
      <circle cx="36" cy="81" r="3" fill="#fffaf0" />
      <circle cx="84" cy="81" r="3" fill="#fffaf0" />
    </>
  ),
  cup: (
    <>
      <rect width="120" height="108" fill="#fff3e2" />
      <path d="M46 34c-5-6 5-9 0-16M60 34c-5-6 5-9 0-16M74 34c-5-6 5-9 0-16" {...line} stroke="#c9a58c" />
      <path d="M86 52h8a10 10 0 0 1 0 22h-9" {...line} />
      <path d="M32 44h56v24a20 20 0 0 1-20 20H52a20 20 0 0 1-20-20z" fill="#fffdfa" {...line} />
      <ellipse cx="60" cy="45" rx="28" ry="6" fill="#8a5a3c" {...line} />
      <path d="M24 94h72" {...line} />
      <circle cx="50" cy="65" r="2.4" fill={INK} />
      <circle cx="70" cy="65" r="2.4" fill={INK} />
      <path d="M56 70q4 4 8 0" {...line} />
    </>
  ),
  bicycle: (
    <>
      <rect width="120" height="108" fill="#eaf6e6" />
      <path d="M0 88h120v20H0z" fill="#d3e8c5" />
      <circle cx="34" cy="72" r="18" fill="#fffdfa" {...line} />
      <circle cx="88" cy="72" r="18" fill="#fffdfa" {...line} />
      <path d="M34 72l14-30h28l12 30M34 72h24l18-30M48 42l10 30" {...line} stroke="#d2553f" strokeWidth="3.4" />
      <path d="M41 38h14M76 42l-3-12h11" {...line} strokeWidth="3.4" />
      <circle cx="58" cy="72" r="4" fill="#ffd98a" {...line} />
    </>
  ),
  tent: (
    <>
      <rect width="120" height="108" fill="#33466b" />
      <circle cx="94" cy="22" r="9" fill="#ffe7a8" />
      <path d="M20 18h.1M42 28h.1M66 14h.1M108 44h.1M12 42h.1" stroke="#fff6d8" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M4 84l14-36 14 36zM92 84l12-32 12 32z" fill="#3f7a5a" {...line} />
      <path d="M0 84h120v24H0z" fill="#5d8f5f" />
      <path d="M22 90l38-54 38 54z" fill="#ff9a52" {...line} />
      <path d="M46 90l14-30 14 30z" fill="#ffe7a8" {...line} />
      <path d="M60 36v-8" {...line} />
    </>
  ),
  mountain: (
    <>
      <rect width="120" height="108" fill="#fdeedd" />
      <circle cx="92" cy="26" r="11" fill="#f58a5a" />
      <path d="M-4 90l34-46 26 34 24-50 46 62z" fill="#7fa7b8" {...line} />
      <path d="M80 28l-10 21 8 5 6-6 8 7 5-6z" fill="#fffdfa" {...line} />
      <path d="M0 86q30-10 60 0t60 0v22H0z" fill="#c98b4a" {...line} />
      <path d="M20 96l7-20 7 20zM88 98l7-20 7 20z" fill="#d2553f" {...line} />
      <path d="M27 96v6M95 98v6" {...line} />
    </>
  ),
  pot: (
    <>
      <rect width="120" height="108" fill="#fff3e2" />
      <path d="M44 30c-5-6 5-8 0-15M60 27c-5-6 5-8 0-15M76 30c-5-6 5-8 0-15" {...line} stroke="#c9a58c" />
      <path d="M20 54H8M100 54h12" {...line} strokeWidth="5" />
      <path d="M20 46h80v24a18 18 0 0 1-18 18H38a18 18 0 0 1-18-18z" fill="#d2553f" {...line} />
      <path d="M18 46h84" {...line} strokeWidth="4" />
      <path d="M28 44a32 13 0 0 1 64 0z" fill="#f08a72" {...line} />
      <circle cx="60" cy="31" r="4" fill="#ffd98a" {...line} />
      <path d="M32 58v10" stroke="#fff" strokeOpacity=".6" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  fish: (
    <>
      <rect width="120" height="108" fill="#bfe4f2" />
      <path d="M0 92q30-8 60 0t60 0v16H0z" fill="#f1ddb0" />
      <path d="M100 96c-6-12 8-16 0-30M108 98c-5-9 6-12 1-22" {...line} stroke="#4f9a6b" strokeWidth="4" />
      <path d="M80 52l22-16v32z" fill="#ff9a52" {...line} />
      <ellipse cx="54" cy="52" rx="34" ry="21" fill="#ffb86b" {...line} />
      <path d="M44 32q14-14 24 1" fill="#ff9a52" {...line} />
      <path d="M50 36q8 16 0 32M66 34q7 18 0 36" {...line} stroke="#fffaf0" strokeWidth="4" />
      <circle cx="35" cy="47" r="3.4" fill={INK} />
      <path d="M24 57q5 4 9 0" {...line} />
      <circle cx="16" cy="32" r="4" fill="#eafaff" {...line} strokeWidth="1.6" />
      <circle cx="22" cy="18" r="2.8" fill="#eafaff" {...line} strokeWidth="1.6" />
    </>
  ),
  stall: (
    <>
      <rect width="120" height="108" fill="#eaf6e6" />
      <path d="M0 92h120v16H0z" fill="#d3e8c5" />
      <path d="M22 40v52M98 40v52" {...line} strokeWidth="3.4" />
      <path d="M22 20h76l8 22H14z" fill="#fffdfa" {...line} />
      <path d="M41 20h19v22H36zM79 20h19l8 22H83z" fill="#d2553f" {...line} />
      <rect x="18" y="66" width="84" height="26" fill="#e2b27a" {...line} />
      <path d="M32 66V52h14v14M56 66c-5-14 15-14 10 0M78 66V54l6-4 6 4v12" fill="#ffd98a" {...line} />
    </>
  ),
  car: (
    <>
      <rect width="120" height="108" fill="#e6f4fb" />
      <path d="M0 82h120v26H0z" fill="#c9c4c4" />
      <path d="M10 96h18M48 96h18M86 96h18" stroke="#fffdfa" strokeWidth="4" strokeLinecap="round" />
      <path d="M30 52l10-20h34l14 20z" fill="#cdeaf7" {...line} />
      <path d="M58 32v20" {...line} />
      <path d="M12 76V60q0-8 9-8h72q15 2 15 14v10z" fill="#4f9ab8" {...line} />
      <path d="M100 62h7M13 62h6" {...line} stroke="#ffe7a8" strokeWidth="5" />
      <circle cx="34" cy="77" r="10" fill="#5b3b2e" {...line} />
      <circle cx="86" cy="77" r="10" fill="#5b3b2e" {...line} />
      <circle cx="34" cy="77" r="3.6" fill="#fffaf0" />
      <circle cx="86" cy="77" r="3.6" fill="#fffaf0" />
    </>
  ),
  sofa: (
    <>
      <rect width="120" height="108" fill="#f6eee6" />
      <path d="M0 88h120v20H0z" fill="#e3d2c0" />
      <path d="M26 86v8M94 86v8" {...line} strokeWidth="4" />
      <path d="M24 60V40q0-10 10-10h52q10 0 10 10v20z" fill="#8fb58a" {...line} />
      <path d="M60 30v32" {...line} />
      <path d="M12 54q0-8 8-8t8 8v10h64V54q0-8 8-8t8 8v32H12z" fill="#a9cba3" {...line} />
      <path d="M28 64v12h64V64" {...line} />
      <rect x="64" y="38" width="24" height="16" rx="2" fill="#ffd98a" {...line} transform="rotate(8 76 46)" />
      <path d="M70 47h12" {...line} transform="rotate(8 76 46)" />
    </>
  ),
  piano: (
    <>
      <rect width="120" height="108" fill="#f3ecf8" />
      <path d="M0 92h120v16H0z" fill="#dccfe6" />
      <rect x="22" y="26" width="76" height="66" rx="4" fill="#7a4b3a" {...line} />
      <path d="M38 32h44v14H38z" fill="#fffdfa" {...line} />
      <path d="M46 39h28" {...line} strokeWidth="1.6" />
      <rect x="16" y="54" width="88" height="14" fill="#fffdfa" {...line} />
      <path d="M27 54v14M38 54v14M49 54v14M60 54v14M71 54v14M82 54v14M93 54v14" {...line} strokeWidth="1.6" />
      <path d="M27 54v8M38 54v8M60 54v8M71 54v8M82 54v8" stroke={INK} strokeWidth="5" />
      <path d="M104 40V22l10-3v17" {...line} />
      <ellipse cx="101" cy="41" rx="4" ry="3" fill={INK} />
      <ellipse cx="111" cy="37" rx="4" ry="3" fill={INK} />
    </>
  ),
  garden: (
    <>
      <rect width="120" height="108" fill="#e6f4fb" />
      <circle cx="98" cy="22" r="10" fill="#ffd98a" />
      <path d="M0 66q60-14 120 0v42H0z" fill="#a8764e" {...line} />
      <path d="M0 84q60-12 120 0M0 100q60-10 120 0" {...line} stroke="#8a5a3c" />
      <path d="M46 46q14-8 28 0l-14 46z" fill="#ff8c42" {...line} />
      <path d="M52 56h9M60 68h6M56 78h5" {...line} strokeWidth="1.8" />
      <path d="M60 44C48 34 46 24 50 16c8 5 11 14 10 28zM60 44c0-14 3-23 11-28 4 9 1 18-11 28z" fill="#6fae6a" {...line} />
      <path d="M20 68c-8-4-9-10-8-14 6 1 9 6 8 14zM20 68c0-8 3-12 9-13 1 6-3 11-9 13zM98 68c-8-4-9-10-8-14 6 1 9 6 8 14zM98 68c0-8 3-12 9-13 1 6-3 11-9 13z" fill="#8fc987" {...line} />
    </>
  ),
};

export default function NoticeArt({ name }) {
  const art = ART[name];
  if (!art) return null;
  return (
    <svg viewBox="0 0 120 108" fill="none" aria-hidden="true" focusable="false">
      {art}
    </svg>
  );
}
