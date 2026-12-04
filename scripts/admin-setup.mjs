#!/usr/bin/env node
// Gera as credenciais do admin da Stark. Rode na SUA máquina, nunca cole os valores em chat.
//   node scripts/admin-setup.mjs seu@email.com           (mostra o que fazer)
//   node scripts/admin-setup.mjs seu@email.com --apply   (grava os secrets no Cloudflare via wrangler)
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import readline from 'node:readline';

const email = (process.argv[2] ?? '').trim().toLowerCase();
const apply = process.argv.includes('--apply');
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { console.error('Uso: node scripts/admin-setup.mjs seu@email.com [--apply]'); process.exit(1); }

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: Boolean(process.stdin.isTTY) });
const lines = [];
let waiter = null, closed = false;
rl.on('line', (l) => { if (waiter) { const w = waiter; waiter = null; w(l); } else lines.push(l); });
rl.on('close', () => { closed = true; if (waiter) waiter(''); });
let muted = false;
const write = rl._writeToOutput?.bind(rl);
if (write) rl._writeToOutput = (t) => { if (!muted) write(t); else if (t.length === 1 && t !== '\r' && t !== '\n') rl.output.write('*'); };
function ask(q) {
  process.stdout.write(q); muted = Boolean(process.stdin.isTTY);
  return new Promise((res) => { const done = (l) => { muted = false; process.stdout.write('\n'); res(l); }; if (lines.length) done(lines.shift()); else if (closed) done(''); else waiter = done; });
}
const pw = await ask('Senha do admin (mínimo 14 caracteres): ');
const pw2 = await ask('Repita a senha: ');
rl.close();
if (pw !== pw2) { console.error('As senhas não conferem.'); process.exit(1); }
if (pw.length < 14 || !/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) { console.error('Use 14+ caracteres com maiúscula, minúscula e número.'); process.exit(1); }

const salt = randomBytes(16);
const hash = pbkdf2Sync(pw, salt, 100_000, 32, 'sha256').toString('hex'); // mesmo algoritmo de src/auth.ts
const passHash = `${salt.toString('hex')}:${hash}`;
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const raw = randomBytes(20); let bits = 0, val = 0, totp = '';
for (const b of raw) { val = (val << 8) | b; bits += 8; while (bits >= 5) { totp += A[(val >>> (bits - 5)) & 31]; bits -= 5; } }
const uri = `otpauth://totp/Stark%20Admin:${encodeURIComponent(email)}?secret=${totp}&issuer=Stark%20Admin&algorithm=SHA1&digits=6&period=30`;

const secrets = { ADMIN_EMAIL: email, ADMIN_PASS_HASH: passHash, ADMIN_TOTP_SECRET: totp };
if (apply) {
  for (const [k, v] of Object.entries(secrets)) {
    const win = process.platform === 'win32'; // no Windows o npx é npx.cmd e precisa de shell
    const r = spawnSync(win ? 'npx.cmd' : 'npx', ['wrangler', 'secret', 'put', k], { input: v, stdio: ['pipe', 'inherit', 'inherit'], shell: win });
    if (r.status !== 0) { console.error(`Falhou ao gravar ${k}.` + (r.error ? ` Motivo: ${r.error.message}` : '') + '\nSe persistir, rode "npx wrangler login" e tente de novo.'); process.exit(1); }
  }
  console.log('\nSecrets gravados. Rode: npm run deploy');
} else {
  console.log('\nGrave cada valor com:  npx wrangler secret put NOME   (cole o valor quando pedir)\n');
  for (const [k, v] of Object.entries(secrets)) console.log(`${k}\n${v}\n`);
}
console.log('\n=== iPHONE ===');
console.log('1) Abra o app Câmera e aponte para o QR code abaixo, ou');
console.log('2) App Senhas (iOS 18+): toque em + > Código de verificação > Inserir chave de configuração, ou');
console.log('3) Google Authenticator / Microsoft Authenticator / 1Password: adicionar conta > inserir chave.\n');
try { const qr = (await import('qrcode-terminal')).default; qr.generate(uri, { small: true }); }
catch { console.log('(Rode "npm install" para exibir o QR code aqui.)'); }
console.log('\nChave de configuração (tipo "baseado em tempo"):');
console.log(totp);
console.log('\nLink otpauth (abra no iPhone):\n' + uri);
console.log('\nGuarde o segredo em local seguro. Quem tiver senha + este segredo entra no admin.');
