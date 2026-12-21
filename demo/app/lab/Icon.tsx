import React from 'react';

const paths = {
  plus: 'M4 12h16M12 4v16',
  file: 'M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4q0-2 2-2Zm7 0v6h6M8 13h7m-7 4h5',
  text: 'M5 7V4h14v3m-7-3v16M8 20h8',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18',
  quote: 'M4 8h6v7a4 4 0 0 1-4 4m-2-4V8m0 7h6m4-7h6v7a4 4 0 0 1-4 4m-2-4V8m0 7h6',
  layers: 'M2 8 12 2l10 6-10 6L2 8Zm0 4 10 6 10-6M2 16l10 6 10-6',
  photo: 'M5 3h14q3 0 3 3v12q0 3-3 3H5q-3 0-3-3V6q0-3 3-3ZM2 17l6-6 5 5 4-4 5 5M17 8a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 1 1 2.5 0Z',
  undo: 'M8 5 3 10l5 5M4 10h11a6 6 0 0 1 0 12h-1',
  redo: 'm16 5 5 5-5 5m4-5H9a6 6 0 0 0 0 12h1',
  close: 'M5 5l14 14M5 19 19 5',
  check: 'M4 13l5 5L20 6',
  star: 'M12 2l3.1 6.5 7 1-5.1 5 .95 7L12 18.3 5.9 21.5l1-7-5-5 7-1Z',
  heart: 'M12 21 3.8 13C-2 6.2 6 1 12 7c6-6 14-.8 8.2 6Z',
  sun: 'M12 1v2.3m0 17.4V23M1 12h2.3m17.4 0H23M4.2 4.2l1.6 1.6m12.4 12.4 1.6 1.6M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6M17.5 12a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0Z',
  color: 'M18 8a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM14 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM22 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0Z',
  pencil: 'm4 15 12-12a2.4 2.4 0 0 1 3.4 0L21 4.6a2.4 2.4 0 0 1 0 3.4L9 20l-6 1 1-6Zm10-10 5 5M4 15l5 5',
  eraser: 'm3 13 10-10a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3L11 21H8l-5-5a2 2 0 0 1 0-3Zm5-5 8 8m-5 5h10',
  trash: 'M3 6h18M9 6V3h6v3m4 0-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6m5 4v7m4-7v7',
  circle: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  capsule: 'M8 6h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 6Z',
};
export function Icon({ name, filled }: { name: keyof typeof paths; filled?: boolean }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22" fill={filled ? 'currentColor' : 'none'}
    fillRule={name === 'color' ? 'evenodd' : 'nonzero'}
    stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
