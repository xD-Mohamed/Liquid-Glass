'use client';

import React, { useEffect, useRef, useState } from 'react';
import { paintScene } from './art';
import { Kit } from './Kit';
import { Icon } from './Icon';
import './style.css';

const SCENES = ['Ocean', 'Sunset', 'Jade'];

export default function LabPage() {
  const [scene, setScene] = useState(0);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const art = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = art.current!;
    const draw = () => paintScene(node, scene, false);
    draw();
    const resize = new ResizeObserver(draw);
    resize.observe(node);
    return () => resize.disconnect();
  }, [scene]);

  return (
    <main className="lab" data-theme={theme} data-page="Kit">
      <canvas className="lab-art" ref={art} aria-hidden="true" />
      <header className="lab-head" data-theme="dark" style={{ gridTemplateColumns: '1fr auto' }}>
        <h1>
          <Icon name="layers" />
          Liquid Glass
        </h1>
        <button
          type="button"
          className="kit-theme-btn lab-wallpaper"
          aria-label="Next scene"
          title={SCENES[scene]}
          onClick={() => setScene((scene + 1) % SCENES.length)}
        >
          <Icon name="photo" />
          <span>{SCENES[scene]}</span>
        </button>
      </header>
      <section className="lab-stage" aria-label="Liquid Glass interactive lab">
        <Kit theme={theme} scene={scene} onThemeChange={setTheme} />
      </section>
      <footer className="lab-foot">
        Explore refracting glass components, motion, and adaptive navigation
      </footer>
    </main>
  );
}
