'use client';

import Link from 'next/link';
import { GlassBadge, GlassButton, GlassCard } from '@xd-mohamed/liquid-glass';
import { Install } from '@/components/Install';
import { ThemeProvider } from '@/components/theme';

const HIGHLIGHTS = [
  { title: 'One Canonical API', desc: 'One clean Glass* component per UI type — zero duplicate imports or wrapper clutter.' },
  { title: 'Shared WebGL2 Optics', desc: 'One offscreen WebGL2 context drives SDF refraction, dispersion, and spring physics smoothly.' },
  { title: 'Heavy Liquid Tab Bar', desc: 'Thick draggable GlassLens refraction with an optional detached morphing Search droplet.' },
  { title: 'Cross-Browser Ready', desc: 'Engineered for Chrome, Safari, Firefox, and Android with dark and light themes.' },
];

export default function HomePage() {
  return (
    <ThemeProvider>
      <main
        style={{
          minHeight: '100svh',
          background:
            'repeating-linear-gradient(120deg, rgb(255 255 255 / 0.04) 0px, rgb(255 255 255 / 0.04) 1px, transparent 1px, transparent 48px), radial-gradient(60% 52% at 16% 14%, rgb(56 189 248 / 0.52) 0%, transparent 62%), radial-gradient(52% 48% at 86% 20%, rgb(192 132 252 / 0.46) 0%, transparent 60%), radial-gradient(55% 52% at 68% 86%, rgb(251 113 133 / 0.38) 0%, transparent 64%), radial-gradient(48% 48% at 24% 80%, rgb(52 211 153 / 0.32) 0%, transparent 62%), #08152e',
          color: '#f5f7fc',
          padding: 'max(48px, env(safe-area-inset-top)) clamp(20px, 5vw, 72px) 64px',
        }}
        data-theme="dark"
      >
        <section style={{ maxWidth: 1040, margin: '0 auto', display: 'grid', gap: 36 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <strong style={{ fontSize: 18, letterSpacing: '-0.03em' }}>Liquid Glass</strong>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <GlassButton size="sm" asChild>
                <Link href="/docs">Docs</Link>
              </GlassButton>
              <GlassButton size="sm" material="tinted" className="bg-blue-600 text-white" asChild>
                <Link href="/lab">Open Lab</Link>
              </GlassButton>
            </div>
          </div>

          <div style={{ maxWidth: 720, display: 'grid', gap: 18, paddingBlock: '36px 12px' }}>
            <div style={{ position: 'relative', width: 'fit-content' }}>
              <GlassBadge className="bg-blue-600">v5.0.0</GlassBadge>
            </div>
            <h1 style={{ margin: 0, fontSize: 'clamp(40px, 6vw, 68px)', lineHeight: 1.04, letterSpacing: '-0.045em' }}>
              Universal Liquid Glass for React
            </h1>
            <p style={{ margin: 0, fontSize: 18, lineHeight: 1.55, color: 'rgb(226 234 248 / 0.82)' }}>
              Real WebGL2 optical refraction, spring-physics interactions, and one canonical <code>Glass*</code> component per UI type — built for React 17–19 and Next.js.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, paddingTop: 8 }}>
              <GlassButton size="lg" material="tinted" className="bg-blue-600 text-white" asChild>
                <Link href="/lab">Explore Interactive Lab</Link>
              </GlassButton>
              <GlassButton size="lg" asChild>
                <Link href="/docs">Documentation</Link>
              </GlassButton>
              <GlassButton size="lg" asChild>
                <a href="https://github.com/xD-Mohamed/Liquid-Glass" target="_blank" rel="noreferrer">GitHub</a>
              </GlassButton>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            {HIGHLIGHTS.map((h) => (
              <GlassCard key={h.title} className="flex flex-col gap-2 p-5">
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 650, letterSpacing: '-0.02em' }}>{h.title}</h2>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: 'rgb(226 234 248 / 0.78)' }}>{h.desc}</p>
              </GlassCard>
            ))}
          </div>

          <div style={{ marginTop: 24 }}>
            <Install />
          </div>

          <footer style={{ textAlign: 'center', fontSize: 13, color: 'rgb(226 234 248 / 0.65)', paddingTop: 24 }}>
            <p style={{ margin: 0 }}>
              <Link href="/lab" style={{ color: 'inherit' }}>Lab</Link> · <Link href="/docs" style={{ color: 'inherit' }}>Docs</Link> ·{' '}
              <a href="/llms.txt" style={{ color: 'inherit' }}>llms.txt</a> ·{' '}
              <a href="https://github.com/xD-Mohamed/Liquid-Glass" target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>GitHub</a>
            </p>
            <p style={{ margin: '8px 0 0' }}>MIT License · © 2026 xD-Mohamed · Not affiliated with Apple Inc.</p>
          </footer>
        </section>
      </main>
    </ThemeProvider>
  );
}
