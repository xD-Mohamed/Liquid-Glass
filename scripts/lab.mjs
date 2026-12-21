// Standalone, network-free preview of the unified Liquid Glass v5.0.0 Lab.
import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';

async function run() {
  const { outputFiles } = await build({
    stdin: {
      contents: `import { createRoot } from 'react-dom/client';
        import Demo from './demo/app/lab/page';
        createRoot(document.getElementById('lab')).render(<Demo />);`,
      resolveDir: process.cwd(),
      loader: 'tsx',
    },
    define: { 'process.env.NODE_ENV': '"production"' },
    jsx: 'automatic',
    bundle: true,
    write: false,
    minify: true,
    outdir: 'dist',
    target: ['es2020', 'safari16'],
  });
  const get = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text;
  const script = get('.js');
  const page = `<!doctype html><html lang="en" data-theme="dark"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Liquid Glass · Interactive Lab</title><link rel="icon" href="data:,">
<style>body{margin:0;color-scheme:dark;background:#0d2547}${get('.css')}</style>
<div id="lab"></div><script>${script.replace(/<\/script/gi, '<\\/script')}</script></html>`;
  await mkdir('demo/out', { recursive: true });
  await writeFile('demo/out/Liquid-Glass.html', page);
  console.log('Open demo/out/Liquid-Glass.html');
}

await run();
