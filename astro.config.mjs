// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import pagefind from 'astro-pagefind';
import { defineConfig } from 'astro/config';

import remarkMath from 'remark-math';
import remarkToc from 'remark-toc';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeKatex from 'rehype-katex';
import rehypeSlug from 'rehype-slug';

import { remarkReadingTime } from './src/lib/remark-reading-time.mjs';
import { transformerRunnable } from './src/lib/shiki-transformers.mjs';

// https://astro.build/config
export default defineConfig({
	site: 'https://blog.dxdxffg.dev',
	integrations: [mdx(), sitemap(), pagefind()],
	markdown: {
		shikiConfig: {
			// GitHub Dark (현재 GitHub 기본 다크 테마). Shiki 내장 테마 이름: https://shiki.style/themes
			theme: 'github-dark-default',
			// ```js run / ```python run / ```c run / ```java run → 실행 버튼
			transformers: [transformerRunnable()],
		},
		processor: unified({
			// 따옴표를 “ ” 로 바꾸지 않음 (코드/한글 글에서 어색함)
			smartypants: false,
			remarkPlugins: [
				remarkMath,
				// 본문에 "## 목차" 제목을 넣으면 그 자리에 목차가 생성됨
				[remarkToc, { heading: '목차', tight: true }],
				remarkReadingTime,
			],
			rehypePlugins: [
				rehypeKatex,
				rehypeSlug,
				[rehypeAutolinkHeadings, { behavior: 'wrap' }],
			],
		}),
	},
});
