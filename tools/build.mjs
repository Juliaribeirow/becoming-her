// Gera versões de arquivo único a partir de app.html + css/ + js/.
//   node tools/build.mjs            → index.html e dist/becoming-her.html (documento completo)
//   node tools/build.mjs <saida>    → também grava <saida> sem <html>/<head>/<body>
//                                     (formato usado para publicar como página)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'app.html'), 'utf8');
const css = readFileSync(join(root, 'css/styles.css'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const js = scripts.map(src => `/* ${src} */\n` + readFileSync(join(root, src), 'utf8')).join('\n');
const safeJs = js.replace(/<\/script/gi, '<\\/script');

const fonts = html.match(/<link rel="preconnect"[\s\S]*?display=swap">/)[0];
const app = html.match(/<!--APP-->([\s\S]*?)<!--\/APP-->/)[1];

const full = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>2027.1</title>
${fonts}
<style>
${css}
</style>
</head>
<body>
${app}
<script>
${safeJs}
</script>
</body>
</html>
`;
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/becoming-her.html'), full);
writeFileSync(join(root, 'index.html'), full);
console.log('dist/becoming-her.html', (full.length / 1024).toFixed(0) + ' KB');

if (process.argv[2]) {
  const page = `<title>2027.1</title>
<meta name="claude:viewport-fit-sides" content="cover">
${fonts.replace(/<link rel="preconnect"[^>]*>\n?/g, '')}
<style>
${css}
</style>
${app}
<script>
${safeJs}
</script>
`;
  writeFileSync(process.argv[2], page);
  console.log(process.argv[2], (page.length / 1024).toFixed(0) + ' KB');
}
