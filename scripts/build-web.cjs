#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = process.cwd();
const sourceHtml = path.join(root, 'index.html');
const outputDir = path.join(root, 'www');

if (!fs.existsSync(sourceHtml)) throw new Error('index.html در ریشه پروژه پیدا نشد.');
fs.mkdirSync(outputDir, { recursive: true });
let html = fs.readFileSync(sourceHtml, 'utf8');

const scripts = ['bedolat-pro.js', 'bedolat-enrichment.js', 'bourse-behzad-strategy.js'];
for (const name of scripts) html = html.replaceAll('<script src="' + name + '"></script>', '');
if (!/<\/body>/i.test(html)) throw new Error('تگ پایانی body در index.html پیدا نشد.');
const injected = scripts.map(name => '<script src="' + name + '"></script>').join('');
html = html.replace(/<\/body>/i, injected + '</body>');
fs.writeFileSync(path.join(outputDir, 'index.html'), html, 'utf8');

for (const name of scripts) {
  const from = path.join(root, name);
  if (!fs.existsSync(from)) throw new Error(name + ' پیدا نشد.');
  fs.copyFileSync(from, path.join(outputDir, name));
}
const built = fs.readFileSync(path.join(outputDir, 'index.html'), 'utf8');
for (const name of scripts) {
  const tag = '<script src="' + name + '"></script>';
  if (built.split(tag).length - 1 !== 1) throw new Error('تزریق اسکریپت ' + name + ' ناموفق بود.');
}
console.log('Web assets آماده شد؛ هر سه اسکریپت دقیقاً یک‌بار تزریق و کپی شدند.');
