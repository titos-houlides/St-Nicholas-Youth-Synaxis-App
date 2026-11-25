import { execFileSync } from 'node:child_process';
import { files, root, read } from '../tests/helpers.mjs';

const sources = files().filter(p => /\.(?:js|mjs)$/.test(p));
for (const p of sources) execFileSync(process.execPath, ['--check', p], { cwd: root, stdio: 'pipe' });
const html = read('index.html').toString();
for (const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
  if (match[1].trim()) execFileSync(process.execPath, ['--check'], { input: match[1], stdio: ['pipe', 'pipe', 'pipe'] });
}
console.log(`Syntax passed: ${sources.length} JS/MJS files and inline HTML script.`);
for (const p of files()) {
  if (!/\.(?:js|mjs|html|css|json|txt|md|webmanifest)$/.test(p)) continue;
  const text = read(p).toString();
  const patterns = [ /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    /\bgh[pousr]_[A-Za-z0-9_]{30,}/, /\bgithub_pat_[A-Za-z0-9_]{30,}/,
    /\bsb_secret_[A-Za-z0-9_-]{15,}/, /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
    /[a-z]+:\/\/[^\s/:]+:[^\s/@]+@/ ];
  if (patterns.some(pattern => pattern.test(text))) throw Error(`Potential credential in ${p}; inspect locally.`);
  for (const match of text.matchAll(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g)) {
    const payload = JSON.parse(Buffer.from(match[0].split('.')[1], 'base64url'));
    if (payload.role === 'service_role') throw Error(`Privileged JWT in ${p}`);
  }
}
console.log('Pattern-based credential scan passed (not a proof that arbitrary secrets are absent).');
execFileSync(process.execPath, ['--test', ...files().filter(p => p.endsWith('.test.mjs'))], { cwd: root, stdio: 'inherit' });
