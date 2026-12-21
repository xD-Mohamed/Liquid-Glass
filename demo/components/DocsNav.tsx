'use client';

import { GlassButton } from '@xd-mohamed/liquid-glass';
import { DocsThemeToggle } from './DocsThemeToggle';
import { ArrowLeft, GitHub, Npm } from './icons';

/** The docs page's pinned top links, as liquid glass buttons. */
export function DocsNav({ repository, npm }: { repository: string; npm: string }) {
  return (
    <nav className="docs__nav" aria-label="Documentation">
      <GlassButton size="sm" className="docs__back" asChild>
        <a href="/"><ArrowLeft size={15} /> Live demo</a>
      </GlassButton>
      <GlassButton size="sm" asChild>
        <a href={repository} target="_blank" rel="noreferrer"><GitHub size={16} /> GitHub</a>
      </GlassButton>
      <GlassButton size="sm" asChild>
        <a href={npm} target="_blank" rel="noreferrer"><Npm size={15} /> Package</a>
      </GlassButton>
      <DocsThemeToggle />
    </nav>
  );
}
