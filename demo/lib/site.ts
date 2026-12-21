import { version } from '../../package.json';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://github.com/xD-Mohamed/Liquid-Glass').replace(/\/$/, '');
export const SITE_TITLE = 'Liquid Glass for React';
export const SITE_DESCRIPTION = 'Universal Liquid Glass UI library for React and Next.js — one canonical Glass* component per UI type with real WebGL2 refraction, spring physics, and cross-browser support.';
export const PACKAGE_VERSION = version;
export const UPDATED = '2026-12-21';
export const REPOSITORY = 'https://github.com/xD-Mohamed/Liquid-Glass';
export const NPM_URL = 'https://www.npmjs.com/package/@xd-mohamed/liquid-glass';

export const COMPONENT_NAMES = [
  'GlassButton',
  'GlassActionButton',
  'GlassButtonGroup',
  'GlassSlideToConfirm',
  'GlassTabBar',
  'GlassToolbar',
  'GlassSidebar',
  'GlassTabs',
  'GlassCounter',
  'GlassLens',
  'GlassCheckbox',
  'GlassSwitch',
  'GlassSlider',
  'GlassSelect',
  'GlassInput',
  'GlassSearch',
  'GlassComposer',
  'GlassDialog',
  'GlassPopover',
  'GlassMenu',
  'GlassDropdownMenu',
  'GlassContextMenu',
  'GlassSheet',
  'GlassToaster',
  'GlassAccordion',
  'GlassCard',
  'GlassBadge',
  'GlassSwipeList',
  'GlassThinkingOrbs',
  'GlassProgress',
  'GlassSpinner',
  'GlassCarousel',
  'GlassDateReel',
];

export const KEYWORDS = [
  'liquid glass',
  'liquid glass react',
  'liquid glass nextjs',
  'webgl2 liquid glass',
  'apple liquid glass',
  'glassmorphism react',
  'glass ui components',
  'react ui library',
  '@xd-mohamed/liquid-glass',
];

export const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Person', '@id': `${SITE_URL}/#author`, name: 'xD-Mohamed', url: 'https://github.com/xD-Mohamed', sameAs: ['https://github.com/xD-Mohamed'] },
    { '@type': 'Organization', '@id': `${SITE_URL}/#publisher`, name: 'xD-Mohamed', url: REPOSITORY, logo: { '@type': 'ImageObject', url: `${SITE_URL}/LG-Logo.png`, width: 1080, height: 1080 } },
    { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: 'Liquid Glass for React', alternateName: 'Liquid Glass', url: `${SITE_URL}/`, description: SITE_DESCRIPTION, inLanguage: 'en', creator: { '@id': `${SITE_URL}/#author` }, publisher: { '@id': `${SITE_URL}/#publisher` } },
    {
      '@type': 'WebPage', '@id': `${SITE_URL}/#webpage`, url: `${SITE_URL}/`, name: SITE_TITLE, description: SITE_DESCRIPTION,
      inLanguage: 'en', isPartOf: { '@id': `${SITE_URL}/#website` }, about: { '@id': `${SITE_URL}/#software` },
      primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE_URL}/LG-Logo.png` }, dateModified: UPDATED,
    },
    {
      '@type': 'SoftwareApplication', '@id': `${SITE_URL}/#software`, name: '@xd-mohamed/liquid-glass',
      alternateName: 'Liquid Glass for React', url: `${SITE_URL}/`, description: SITE_DESCRIPTION,
      applicationCategory: 'DeveloperApplication', applicationSubCategory: 'UI component library', operatingSystem: 'Web',
      softwareVersion: PACKAGE_VERSION, dateModified: UPDATED, keywords: KEYWORDS.join(', '),
      softwareRequirements: 'React 17 or later and React DOM 17 or later', installUrl: REPOSITORY, downloadUrl: REPOSITORY,
      image: `${SITE_URL}/LG-Logo.png`,
      featureList: [
        'One canonical Glass* component per UI type',
        'Shared WebGL2 optical refraction engine with Snell bevels and dispersion',
        'Heavy liquid GlassTabBar with detached morphing Search droplet',
        'Cross-browser optics across Chrome, Safari, Firefox, and Android',
        'Light and dark themes via data-theme or .dark class selectors',
        'AI-ready llms.txt and docs/AI-GUIDE.md reference',
        ...COMPONENT_NAMES,
      ],
      publisher: { '@id': `${SITE_URL}/#publisher` },
      license: 'https://opensource.org/licenses/MIT', isAccessibleForFree: true,
      author: { '@id': `${SITE_URL}/#author` }, sameAs: [REPOSITORY],
    },
  ],
};
