import React, { useCallback, useEffect, useRef, useState } from 'react';
import { traceResult } from './trace.js';

const PAD = 560;
const GLYPH_FONT = `700 ${PAD * 0.75}px "Zen Maru Gothic"`;

function drawGlyph(g, char) {
  g.font = `${GLYPH_FONT}, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(char, PAD / 2, PAD / 2 + 20);
}

/* A letter to trace. foot({ ready, tone, message }) says how it is going */
export function TracePad({ letter, foot }) {
  const padRef = useRef(null);
  const inkRef = useRef(null);
  const [passed, setPassed] = useState(false);
  const drawing = useRef(null);

  const clear = useCallback(() => {
    const g = padRef.current.getContext('2d');
    const dark = document.documentElement.dataset.theme === 'dark';
    g.clearRect(0, 0, PAD, PAD);
    g.strokeStyle = dark ? '#5f422c' : '#f0dccb';
    g.lineWidth = 4;
    g.setLineDash([14, 14]);
    g.beginPath();
    g.moveTo(PAD / 2, 30);
    g.lineTo(PAD / 2, PAD - 30);
    g.moveTo(30, PAD / 2);
    g.lineTo(PAD - 30, PAD / 2);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = dark ? '#6d4a31' : '#f3d9c2';
    drawGlyph(g, letter);
    if (!inkRef.current) {
      inkRef.current = document.createElement('canvas');
      inkRef.current.width = inkRef.current.height = PAD;
    }
    inkRef.current.getContext('2d', { willReadFrequently: true }).clearRect(0, 0, PAD, PAD);
    setPassed(false);
  }, [letter]);

  useEffect(() => {
    let alive = true;
    clear();
    foot({ message: 'Trace over the pale shape.' });
    document.fonts
      .load(GLYPH_FONT, letter)
      .then(() => alive && !drawing.current && clear())
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [clear, foot, letter]);

  const at = (e) => {
    const r = padRef.current.getBoundingClientRect();
    return [((e.clientX - r.left) * PAD) / r.width, ((e.clientY - r.top) * PAD) / r.height];
  };
  const stroke = (canvas, from, to, color) => {
    const g = canvas.getContext('2d');
    g.strokeStyle = color;
    g.lineWidth = 38;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(...from);
    g.lineTo(...to);
    g.stroke();
  };
  const move = (to) => {
    stroke(padRef.current, drawing.current, to, '#ff8a34');
    stroke(inkRef.current, drawing.current, to, '#000');
    drawing.current = to;
  };
  const lift = () => {
    if (!drawing.current) return;
    drawing.current = null;
    if (passed) return;
    const result = traceResult(inkRef.current, (g) => drawGlyph(g, letter), PAD);
    if (result === 'good') {
      setPassed(true);
      foot({ ready: true, tone: 'good', message: 'Lovely writing!' });
    } else if (result === 'messy')
      foot({ tone: 'bad', message: 'Stay on the pale shape. Tap Clear to try again.' });
    else foot({ message: 'Good. Keep tracing the rest.' });
  };

  return (
    <>
      <canvas
        ref={padRef}
        className="rm-pad"
        width={PAD}
        height={PAD}
        role="img"
        aria-label={`Writing pad for ${letter}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drawing.current = at(e);
          move(drawing.current);
        }}
        onPointerMove={(e) => drawing.current && move(at(e))}
        onPointerUp={lift}
        onPointerCancel={lift}
      />
      <div className="rm-row">
        <button
          className="rm-btn alt"
          onClick={() => {
            clear();
            foot({ message: 'Trace over the pale shape.' });
          }}
        >
          Clear
        </button>
        {!passed && (
          <button
            className="rm-link"
            onClick={() => foot({ ready: true, message: 'You can come back to this one.' })}
          >
            Skip writing
          </button>
        )}
      </div>
    </>
  );
}
