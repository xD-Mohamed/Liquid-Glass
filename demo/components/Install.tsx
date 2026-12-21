'use client';

import { useState } from 'react';
import { GlassButton } from '@xd-mohamed/liquid-glass';
import { CodeBlock } from './CodeBlock';
import { Check, Copy } from './icons';

const COMMAND = 'npm i git+https://github.com/xD-Mohamed/Liquid-Glass.git';

const SNIPPET = `'use client';

import { useState } from 'react';
import { GlassButton, GlassCard, GlassSlider, GlassSwitch } from '@xd-mohamed/liquid-glass';
import '@xd-mohamed/liquid-glass/styles.css';

export default function QuickSettings() {
  const [wifi, setWifi] = useState(true);
  const [volume, setVolume] = useState(60);

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg, #0f172a, #1d4ed8, #7e22ce)' }}>
      <GlassCard live className="grid w-80 gap-4 p-5">
        <GlassSwitch label="Wi-Fi" checked={wifi} onChange={setWifi} />
        <GlassSlider label="Volume" value={volume} onChange={setVolume} />
        <GlassButton material="tinted" className="bg-blue-600 text-white" onClick={() => console.log({ wifi, volume })}>
          Save
        </GlassButton>
      </GlassCard>
    </main>
  );
}`;

const PROMPT = `Add Liquid Glass to this React / Next.js app using @xd-mohamed/liquid-glass.

1. Install: npm i git+https://github.com/xD-Mohamed/Liquid-Glass.git
2. Import once at app root: import '@xd-mohamed/liquid-glass/styles.css';
3. Use ONE canonical Glass* component per UI type:
   - Buttons: GlassButton, GlassActionButton, GlassButtonGroup, GlassSlideToConfirm
   - Navigation: GlassTabBar (heavy liquid lens + searchLabel droplet), GlassToolbar, GlassSidebar
   - Tabs: GlassTabs, GlassCounter
   - Controls: GlassCheckbox, GlassSwitch, GlassSlider, GlassSelect, GlassInput, GlassSearch, GlassComposer
   - Overlays: GlassDialog, GlassPopover, GlassMenu, GlassDropdownMenu, GlassContextMenu, GlassSheet, GlassToaster, GlassAccordion
   - Cards & Status: GlassCard, GlassBadge, GlassSwipeList, GlassThinkingOrbs, GlassProgress, GlassSpinner
   - Media & Pickers: GlassCarousel, GlassDateReel
4. Full AI reference: llms.txt and docs/AI-GUIDE.md in https://github.com/xD-Mohamed/Liquid-Glass`;

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((k) => (k === key ? null : k)), 1600);
    } catch {
      /* clipboard blocked */
    }
  };
  return { copied, copy };
}

export function InstallCommand({ className }: { className?: string }) {
  const { copied, copy } = useCopy();
  return (
    <div className={['install__command', className].filter(Boolean).join(' ')}>
      <code>{COMMAND}</code>
      <GlassButton
        size="sm"
        icon={copied === 'cmd' ? <Check size={16} /> : <Copy size={16} />}
        aria-label={copied === 'cmd' ? 'Copied' : 'Copy install command'}
        onClick={() => copy('cmd', COMMAND)}
      />
    </div>
  );
}

export function Install() {
  const { copied, copy } = useCopy();
  return (
    <section className="install" id="install">
      <header className="section-head">
        <h2>Get Started</h2>
      </header>
      <InstallCommand />
      <CodeBlock className="install__snippet" code={SNIPPET} label="example component" />
      <div className="install__links">
        <a className="install__docs" href="/docs">Documentation →</a>
        <GlassButton asChild>
          <a href="/lab">Open Lab</a>
        </GlassButton>
        <GlassButton asChild>
          <a href="https://github.com/xD-Mohamed/Liquid-Glass" target="_blank" rel="noreferrer">GitHub</a>
        </GlassButton>
      </div>
      <div className="agent">
        <header className="section-head">
          <h2>AI Agent Guide</h2>
        </header>
        <div className="agent__card">
          <div className="agent__bar">
            <span className="agent__label">Claude Code · Codex · Cursor · Copilot</span>
            <GlassButton
              size="sm"
              material="tinted"
              className="bg-blue-600 text-white"
              icon={copied === 'prompt' ? <Check size={16} /> : <Copy size={16} />}
              onClick={() => copy('prompt', PROMPT)}
            >
              {copied === 'prompt' ? 'Copied' : 'Copy prompt'}
            </GlassButton>
          </div>
          <pre className="agent__prompt">
            <code>{PROMPT}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
