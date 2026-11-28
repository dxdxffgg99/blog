// GitHub 프로필 README (github.com/<아이디>/<아이디>) 를 GitHub 이 렌더링한 HTML 로 가져온다.
// 빌드할 때 한 번 받아 오며, 실패하면 null (페이지는 대체 내용을 보여 줌).
// GitHub 이 이미 안전하게 정리(sanitize)한 HTML 이라 그대로 넣어도 된다.

export async function getProfileReadme(username: string): Promise<string | null> {
	const headers: Record<string, string> = {
		Accept: 'application/vnd.github.html+json',
		'X-GitHub-Api-Version': '2022-11-28',
		'User-Agent': 'astro-blog-build',
	};
	// GitHub Actions 에서는 토큰을 써서 API 호출 제한(시간당 60회)을 피함
	if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

	try {
		const res = await fetch(`https://api.github.com/repos/${username}/${username}/readme`, { headers });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const html = await res.text();

		const blob = `https://github.com/${username}/${username}/blob/HEAD/`;
		const raw = `https://raw.githubusercontent.com/${username}/${username}/HEAD/`;
		return (
			html
				// 바깥 <article> 껍데기는 div 로 (페이지에 article 이 중첩되지 않게)
				.replace(/<article\b/g, '<div')
				.replace(/<\/article>/g, '</div>')
				// README 안의 상대 경로 링크·이미지를 GitHub 주소로
				.replace(/(<a\b[^>]*\bhref=")(?![a-z][\w+.-]*:|#|\/\/)([^"]+)"/gi, `$1${blob}$2"`)
				.replace(/(<img\b[^>]*\bsrc=")(?![a-z][\w+.-]*:|\/\/)([^"]+)"/gi, `$1${raw}$2"`)
		);
	} catch (err) {
		console.warn(`[github-readme] ${username}/${username} README 를 가져오지 못했습니다: ${(err as Error).message}`);
		return null;
	}
}
