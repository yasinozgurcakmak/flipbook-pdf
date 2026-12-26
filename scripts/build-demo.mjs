// Assembles the GitHub Pages demo into demo-dist/. Run `npm run build` first.
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';

const files = ['demo/index.html', 'dist/flipbook-pdf.iife.js', 'examples/sample.pdf'];
rmSync('demo-dist', { recursive: true, force: true });
mkdirSync('demo-dist');
for (const file of files) copyFileSync(file, `demo-dist/${file.split('/').pop()}`);
console.log('demo-dist/ ready');
