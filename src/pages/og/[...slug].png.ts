// OG 이미지 엔드포인트
//   /og/site.png         → 사이트 기본 카드 (홈, 목록 등)
//   /og/blog/<글 id>.png → 글마다 제목이 들어간 카드
import type { APIRoute, GetStaticPaths } from 'astro';
import { SITE_DESCRIPTION, SITE_TITLE } from '../../consts';
import { type OgOptions, renderOgImage } from '../../lib/og-image';
import { getPosts } from '../../lib/posts';

export const getStaticPaths = (async () => {
	const posts = await getPosts();
	return [
		{ params: { slug: 'site' }, props: { title: SITE_TITLE, description: SITE_DESCRIPTION } },
		...posts.map((post) => ({
			params: { slug: `blog/${post.id}` },
			props: { title: post.data.title, description: post.data.description, tags: post.data.tags },
		})),
	];
}) satisfies GetStaticPaths;

export const GET: APIRoute<OgOptions> = async ({ props }) => {
	const png = await renderOgImage(props);
	return new Response(new Uint8Array(png), {
		headers: { 'Content-Type': 'image/png' },
	});
};
