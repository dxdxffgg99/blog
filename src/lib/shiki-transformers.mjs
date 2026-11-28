/**
 * 코드 블록 meta 에 `run` 이 있으면 data-runnable 속성을 붙인다.
 *
 *   ```js run
 *   console.log('hi')
 *   ```
 *
 * 실제 실행 버튼은 src/components/CodeTools.astro 의 스크립트가 붙인다.
 * @returns {import('shiki').ShikiTransformer}
 */
export function transformerRunnable() {
	return {
		name: 'runnable',
		pre(node) {
			const meta = this.options.meta?.__raw ?? '';
			if (!/(?:^|\s)run(?:\s|$)/.test(meta)) return;
			node.properties['data-runnable'] = '';
		},
	};
}
