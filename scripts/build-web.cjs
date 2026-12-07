#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = process.cwd();
const sourceHtml = path.join(root, 'index.html');
const outputDir = path.join(root, 'www');

if (!fs.existsSync(sourceHtml)) {
  throw new Error('index.html در ریشه پروژه پیدا نشد.');
}

fs.mkdirSync(outputDir, { recursive: true });
let html = fs.readFileSync(sourceHtml, 'utf8');

// Remove previous copies so repeated builds never duplicate script tags.
html = html
  .replace(/<script\\s+src=["']bedolat-pro\\.js["']\\s*><\\/script>/gi, '')
  .replace(/<script\\s+src=["']bedolat-enrichment\\.js["']\\s*><\\/script>/gi, '');

const injected = [
  '<script src="bedolat-pro.js"></script>',
  '<script src="bedolat-enrichment.js"></script>'
].join('');

if (!/<\\/body>/i.test(html)) {
  throw new Error('تگ پایانی body در index.html پیدا نشد.');
}

html = html.replace(/<\\/body>/i, injected + '</body>');
fs.writeFileSync(path.join(outputDir, 'index.html'), html, 'utf8');

for (const name of ['bedolat-pro.js', 'bedolat-enrichment.js']) {
  const from = path.join(root, name);
  if (!fs.existsSync(from)) throw new Error(name + ' پیدا نشد.');
  fs.copyFileSync(from, path.join(outputDir, name));
}

const built = fs.readFileSync(path.join(outputDir, 'index.html'), 'utf8');
for (const name of ['bedolat-pro.js', 'bedolat-enrichment.js']) {
  const count = (built.match(new RegExp('<script\\\\s+src=["\\\\']' + name + '["\\\\']', 'g')) || []).length;
  if (count !== 1) throw new Error('تزریق اسکریپت ' + name + ' ناموفق بود؛ تعداد=' + count);
}

console.log('Web assets آماده شد؛ هر دو اسکریپت دقیقاً یک‌بار و با آدرس معتبر درج شدند.');
