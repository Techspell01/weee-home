import { useEffect, useRef, useState } from 'react';

// Where the pips sit on a 3×3 grid for each face.
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

// A hand-drawn die. While `rolling`, it tumbles through random faces.
export function Die({ value, rolling = false, who = 'me', size = 58 }) {
  const [face, setFace] = useState(value || 1);
  useEffect(() => {
    if (!rolling) { if (value) setFace(value); return undefined; }
    const iv = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 80);
    return () => clearInterval(iv);
  }, [rolling, value]);
  return (
    <span className={`die ${who}${rolling ? ' rolling' : ''}`} style={{ '--die': `${size}px` }} aria-label={rolling ? 'Rolling' : `Rolled ${face}`}>
      {Array.from({ length: 9 }, (_, i) => <i key={i} className={PIPS[face].includes(i) ? 'pip' : ''} />)}
    </span>
  );
}

// Tap to roll: the die tumbles for a moment, then `onRolled(n)` gets the number.
export function useRoll(onRolled, ms = 650) {
  const [rolling, setRolling] = useState(false);
  const busy = useRef(false);
  function roll() {
    if (busy.current) return;
    busy.current = true;
    setRolling(true);
    const n = 1 + Math.floor(Math.random() * 6);
    setTimeout(async () => {
      setRolling(false);
      try { await onRolled(n); } finally { busy.current = false; }
    }, ms);
  }
  return [rolling, roll];
}
