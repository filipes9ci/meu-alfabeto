// Copia o app compilado (dist) para a raiz do repositório, de onde o GitHub Pages o serve.
import { cpSync, rmSync, writeFileSync } from 'node:fs';
const raiz = new URL('../../', import.meta.url), dist = new URL('../dist/', import.meta.url);
for (const p of ['assets', 'voz']) rmSync(new URL(p, raiz), { recursive: true, force: true });
cpSync(dist, raiz, { recursive: true }); writeFileSync(new URL('.nojekyll', raiz), '');
console.log('Pronto: envie as mudanças para o GitHub.');
