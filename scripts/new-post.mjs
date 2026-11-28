#!/usr/bin/env node
// 새 글 파일을 만든다.
//   pnpm new "글 제목"
//   pnpm new "글 제목" --mdx      (.mdx 로 생성)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';

const args = process.argv.slice(2);
const ext = args.includes('--mdx') ? 'mdx' : 'md';
let title = args.filter((a) => !a.startsWith('--')).join(' ').trim();

if (!title) {
	const rl = createInterface({ input: process.stdin, output: process.stdout });
	title = (await rl.question('글 제목: ')).trim();
	rl.close();
}
if (!title) {
	console.error('제목이 필요합니다.');
	process.exit(1);
}

// 로컬 시간대를 포함한 ISO 8601 (예: 2026-11-28T16:40:00+09:00)
const now = new Date();
const pad = (n) => String(Math.abs(Math.trunc(n))).padStart(2, '0');
const offset = -now.getTimezoneOffset();
const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const iso =
	`${date}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}` +
	`${offset >= 0 ? '+' : '-'}${pad(offset / 60)}:${pad(offset % 60)}`;

// 파일명: 날짜-제목 (한글 유지, 공백/특수문자는 -)
const slug = title
	.toLowerCase()
	.normalize('NFC')
	.replace(/[^\p{L}\p{N}]+/gu, '-')
	.replace(/^-+|-+$/g, '');

const dir = 'src/content/blog';
const file = join(dir, `${date}-${slug || 'post'}.${ext}`);

if (existsSync(file)) {
	console.error(`이미 있는 파일입니다: ${file}`);
	process.exit(1);
}

mkdirSync(dir, { recursive: true });
writeFileSync(
	file,
	`---
title: ${JSON.stringify(title)}
description: ""
pubDate: ${iso}
tags: []
draft: true
---

여기에 글을 쓰세요.
`,
);

console.log(`생성됨: ${file}`);
console.log('다 쓰면 draft: true 를 지우거나 false 로 바꾸세요.');
