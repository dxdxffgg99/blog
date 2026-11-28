import { toString } from 'mdast-util-to-string';
import readingTime from 'reading-time';

/**
 * 글의 예상 읽기 시간을 계산해 frontmatter.minutesRead 에 넣는다.
 * (예: "3분")
 */
export function remarkReadingTime() {
	return (tree, file) => {
		const { minutes } = readingTime(toString(tree));
		const frontmatter = (file.data.astro ??= {}).frontmatter ?? (file.data.astro.frontmatter = {});
		frontmatter.minutesRead = `${Math.max(1, Math.ceil(minutes))}분`;
	};
}
