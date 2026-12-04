// Place any global data in this file.
// You can import this data from anywhere in your site by using the `import` keyword.

export const SITE_TITLE = '딕시의 개발 이야기';
export const SITE_DESCRIPTION = '개발과 일상을 기록하는 블로그';

/** 홈 화면·푸터에 표시되는 이름 */
export const AUTHOR = '딕시';
/** 홈 화면 소개 문구 */
export const AUTHOR_BIO = '딕시딕시!';
/** 시작 연도 (푸터 저작권 표시) */
export const SINCE = 2026;

/** GitHub 아이디. 파비콘(탭 아이콘)이 이 계정의 프로필 사진으로 자동 설정됨 */
export const GITHUB_USERNAME = 'dxdxffgg99';

/** 헤더 메뉴 */
export const NAV_LINKS = [
	{ href: '/blog', label: '글' },
	{ href: '/tags', label: '태그' },
	{ href: '/about', label: '소개' },
];

/** 홈 화면 버튼. 필요 없으면 지우고, 원하는 링크를 추가하세요. */
export const SOCIAL_LINKS = [
	{ href: '/rss.xml', label: 'RSS' },
	{ href: `https://github.com/${GITHUB_USERNAME}`, label: 'GitHub' },
	{ href: 'https://discord.com/users/1138786750559436811', label: 'Discord' },
	{ href: 'mailto:dxdxffgg99@gmail.com', label: 'Email' },
];

/**
 * 댓글 (giscus — GitHub Discussions 에 저장)
 * categoryId 가 비어 있으면 댓글창이 표시되지 않음.
 * 설정 방법: https://giscus.app/ko 에서 저장소를 입력하면 repoId / categoryId 를 알려 줌
 */
export const GISCUS = {
	repo: 'dxdxffgg99/blog',
	repoId: 'R_kgDOV--Dnw',
	category: 'blog comment',
	categoryId: 'DIC_kwDOV--Dn84DMpo_',
};

/**
 * 방문자 통계 · 조회수 (GoatCounter — 무료, 쿠키 없음)
 * https://www.goatcounter.com 에서 가입할 때 정한 코드 (예: 'dixie' → dixie.goatcounter.com)
 * 비어 있으면 통계·조회수 기능이 꺼짐.
 */
export const GOATCOUNTER_CODE = 'dxdxffg';
