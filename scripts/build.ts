/**
 * Production build using Bun's native bundler — no Vite, no webpack.
 *
 * Bundles `index.html` and everything it references (TSX, CSS, assets) into
 * `dist/`, then copies static files from `public/`. The output is a fully
 * static site suitable for Bunny.net Storage + CDN (no SSR, no server runtime).
 */
import { existsSync } from 'node:fs';
import { cp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const outdir = join(root, 'dist');

await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });

const result = await Bun.build({
  entrypoints: [join(root, 'index.html')],
  outdir,
  target: 'browser',
  minify: true,
  sourcemap: 'linked',
  naming: {
    entry: '[dir]/[name].[ext]',
    chunk: 'assets/[name]-[hash].[ext]',
    asset: 'assets/[name]-[hash].[ext]',
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
});

if (!result.success) {
  console.error('Build failed:');
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

// Copy static public assets (favicon, etc.) verbatim.
const publicDir = join(root, 'public');
if (existsSync(publicDir)) {
  await cp(publicDir, join(outdir, 'public'), { recursive: true });
}

// SPA fallback: Bunny.net can serve 404.html for unknown routes so deep links
// into the hash router still resolve.
await cp(join(outdir, 'index.html'), join(outdir, '404.html'));

console.log(`Build complete -> ${outdir}`);
for (const output of result.outputs) {
  console.log(`  ${output.path.replace(`${root}/`, '')}  (${(output.size / 1024).toFixed(1)} kB)`);
}
