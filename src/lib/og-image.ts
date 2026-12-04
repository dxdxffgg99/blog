// 빌드 시 OG 이미지(링크 미리보기 카드, 1200×630 PNG)를 만든다.
// satori 로 SVG 를 그리고 sharp 로 PNG 로 변환.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import satori from 'satori';
import sharp from 'sharp';
import { AUTHOR, GITHUB_USERNAME, SITE_TITLE } from '../consts';

const require = createRequire(import.meta.url);
const fontPath = (weight: string) => require.resolve(`pretendard/dist/public/static/Pretendard-${weight}.otf`);

let fontsPromise: Promise<{ name: string; data: Buffer; weight: 400 | 700 }[]> | undefined;
const loadFonts = () =>
	(fontsPromise ??= Promise.all([
		readFile(fontPath('Regular')).then((data) => ({ name: 'Pretendard', data, weight: 400 as const })),
		readFile(fontPath('Bold')).then((data) => ({ name: 'Pretendard', data, weight: 700 as const })),
	]));

// GitHub 프로필 사진. 오프라인 등으로 못 받으면 사진 없이 그린다.
let avatarPromise: Promise<string | undefined> | undefined;
const loadAvatar = () =>
	(avatarPromise ??= fetch(`https://github.com/${GITHUB_USERNAME}.png?size=160`)
		.then(async (res) => {
			if (!res.ok) throw new Error(String(res.status));
			const type = res.headers.get('content-type') ?? 'image/png';
			return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
		})
		.catch((err) => {
			console.warn(`[og-image] GitHub 프로필 사진을 받지 못했습니다 (${err.message}). 사진 없이 생성합니다.`);
			return undefined;
		}));

// satori 는 React 요소 형태의 객체를 받는다.
type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: unknown[]): Node => ({
	type,
	props: { style, children: children.filter((c) => c !== undefined && c !== false) },
});

const C = {
	// GitHub Dark (Primer)
	bg: '#0d1117',
	border: '#3d444d',
	title: '#f0f6fc',
	text: '#f0f6fc',
	muted: '#9198a1',
	teal: '#4493f8',
	blue: '#4493f8',
	purple: '#ab7df8',
};

export interface OgOptions {
	title: string;
	description?: string;
	tags?: string[];
}

export async function renderOgImage({ title, description, tags = [] }: OgOptions): Promise<Buffer> {
	const [fonts, avatar] = await Promise.all([loadFonts(), loadAvatar()]);

	const tree = h(
		'div',
		{
			width: 1200,
			height: 630,
			boxSizing: 'border-box',
			display: 'flex',
			flexDirection: 'column',
			justifyContent: 'space-between',
			padding: '72px 80px',
			background: C.bg,
			borderTop: `10px solid ${C.blue}`,
			fontFamily: 'Pretendard',
			color: C.text,
		},
		// 위: 태그
		h(
			'div',
			{ display: 'flex', gap: 16, fontSize: 28, color: C.teal, height: 40 },
			...tags.slice(0, 4).map((tag) => h('div', {}, `#${tag}`)),
		),
		// 가운데: 제목 + 설명
		h(
			'div',
			{ display: 'flex', flexDirection: 'column', gap: 24 },
			h(
				'div',
				{
					display: 'block',
					fontSize: title.length > 40 ? 56 : 68,
					fontWeight: 700,
					lineHeight: 1.25,
					color: C.title,
					wordBreak: 'keep-all',
					lineClamp: 3,
				},
				title,
			),
			description
				? h(
						'div',
						{ display: 'block', fontSize: 30, lineHeight: 1.45, color: C.muted, wordBreak: 'keep-all', lineClamp: 2 },
						description,
					)
				: undefined,
		),
		// 아래: 프로필
		h(
			'div',
			{ display: 'flex', alignItems: 'center', gap: 20, paddingTop: 32, borderTop: `2px solid ${C.border}` },
			avatar
				? { type: 'img', props: { src: avatar, width: 64, height: 64, style: { borderRadius: 999 } } }
				: undefined,
			h(
				'div',
				{ display: 'flex', flexDirection: 'column' },
				h('div', { fontSize: 28, fontWeight: 700, color: C.title }, AUTHOR),
				h('div', { fontSize: 22, color: C.muted }, SITE_TITLE),
			),
		),
	);

	const svg = await satori(tree as never, { width: 1200, height: 630, fonts });
	return sharp(Buffer.from(svg)).png().toBuffer();
}
