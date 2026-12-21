import type { Metadata } from 'next';
import Link from 'next/link';
import { COMPONENT_GROUPS, FAQS, PERFORMANCE, QUICK_START } from '@/lib/docs';
import { CodeBlock } from '@/components/CodeBlock';
import { DocsNav } from '@/components/DocsNav';
import { ThemeProvider } from '@/components/theme';
import { NPM_URL, REPOSITORY, SITE_URL, UPDATED } from '@/lib/site';

const title = 'Liquid Glass React & Next.js Documentation';
const description = 'Install and use @xd-mohamed/liquid-glass v5.0.0 — one canonical Glass* component per UI type with WebGL2 refraction and cross-browser support.';

export const metadata: Metadata = {
  title: 'Documentation',
  description,
  alternates: { canonical: '/docs', types: { 'text/markdown': '/docs.md' } },
  openGraph: { title, description, url: '/docs', type: 'article', authors: ['xD-Mohamed'], images: [{ url: '/LG-Logo.png', width: 1080, height: 1080, alt: 'Liquid Glass logo' }] },
  twitter: { card: 'summary', title, description, images: ['/LG-Logo.png'] },
};

export default function Documentation() {
  return (
    <ThemeProvider>
      <main className="docs">
        <link rel="alternate" type="text/markdown" href={`${SITE_URL}/docs.md`} />
        <DocsNav repository={REPOSITORY} npm={NPM_URL} />
        <header>
          <h1>Liquid Glass for React</h1>
          <p>
            One canonical <code>Glass*</code> component per UI type, powered by a shared WebGL2 refraction engine with clean cross-browser fallbacks. Maintained by{' '}
            <a href="https://github.com/xD-Mohamed" style={{ whiteSpace: 'nowrap' }}>xD-Mohamed</a>. MIT licensed.
          </p>
        </header>
        <nav className="docs__contents" aria-label="On this page">
          <a href="#quick-start">Quick start</a>
          <a href="#api">Components</a>
          <a href="#performance">Performance</a>
          <a href="#questions">Questions</a>
          <Link href="/lab">Interactive Lab</Link>
        </nav>

        <section id="quick-start">
          <h2>Quick start</h2>
          <CodeBlock code="npm i git+https://github.com/xD-Mohamed/Liquid-Glass.git" label="install command" />
          <p>
            Import <code>@xd-mohamed/liquid-glass/styles.css</code> once at your app root (works with Next.js Turbopack, Vite, Webpack, and React 17–19).
            For AI coding tools, read <a href={`${REPOSITORY}/blob/main/llms.txt`}>llms.txt</a> and{' '}
            <a href={`${REPOSITORY}/blob/main/docs/AI-GUIDE.md`}>docs/AI-GUIDE.md</a>.
          </p>
          <CodeBlock code={QUICK_START} label="quick start code" />
        </section>

        <section id="api">
          <h2>Components</h2>
          {COMPONENT_GROUPS.map((group) => (
            <div key={group.title} style={{ marginTop: 28 }}>
              <h3>{group.title}</h3>
              <div className="docs__table">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Component</th>
                      <th scope="col">Description</th>
                      <th scope="col">Key Props</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.items.map((item) => (
                      <tr key={item.name}>
                        <th scope="row"><code>{item.name}</code></th>
                        <td>{item.description}</td>
                        <td><code>{item.props}</code></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>

        <section id="performance">
          <h2>Architecture & performance</h2>
          <ul>{PERFORMANCE.points.map((p) => <li key={p}>{p}</li>)}</ul>
          <h3>Tips</h3>
          <ul>{PERFORMANCE.tips.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>

        <section id="questions">
          <h2>Common questions</h2>
          {FAQS.map((f) => (
            <details key={f.question}>
              <summary>{f.question}</summary>
              <p>{f.answer}</p>
            </details>
          ))}
        </section>

        <footer>
          <p>
            <Link href="/">Home</Link> · <Link href="/lab">Interactive Lab</Link> · <a href="/docs.md">Markdown</a> · <a href="/llms.txt">llms.txt</a>
          </p>
          <p>Updated {UPDATED} · MIT license · xD-Mohamed</p>
        </footer>
      </main>
    </ThemeProvider>
  );
}
