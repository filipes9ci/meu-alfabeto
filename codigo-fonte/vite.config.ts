import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Escreve em dist/sw.js a lista exata de arquivos do build: tudo fica disponível offline após a primeira abertura. */
function offline(): Plugin {
  let out = 'dist';
  return { name: 'offline', apply: 'build', configResolved(c) { out = c.build.outDir; }, closeBundle() {
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
    const files = walk(out).filter((f) => !/sw\.js$|\.map$|\.nojekyll$/.test(f)), h = createHash('sha1'); files.sort().forEach((f) => h.update(f).update(readFileSync(f)));
    const list = ['./', ...files.map((f) => './' + relative(out, f).replaceAll('\\', '/'))];
    writeFileSync(join(out, 'sw.js'), readFileSync('public/sw.js', 'utf8').replace("'__VERSAO__'", JSON.stringify(h.digest('hex').slice(0, 10))).replace('[/*__ARQUIVOS__*/]', JSON.stringify(list)));
  } };
}
// base relativa: funciona em qualquer nome de repositório e também em domínio próprio.
export default defineConfig({ base: './', plugins: [react(), offline()], build: { outDir: 'dist', target: 'es2022', assetsInlineLimit: 0 } });
