// 블로그 코드 블록의 JavaScript 를 Web Worker 안에서 실행한다.
// 페이지(DOM)와 분리되어 있고, 무한 루프는 페이지 쪽에서 시간 초과로 worker 를 종료한다.

const inspect = (value, depth = 0) => {
	if (typeof value === 'string') return depth === 0 ? value : JSON.stringify(value);
	if (value instanceof Error) return value.stack || `${value.name}: ${value.message}`;
	if (typeof value === 'function') return `[Function ${value.name || '(anonymous)'}]`;
	if (typeof value === 'bigint') return `${value}n`;
	if (typeof value === 'symbol' || value === undefined || value === null || typeof value !== 'object')
		return String(value);
	if (depth > 3) return Array.isArray(value) ? '[Array]' : '[Object]';
	if (Array.isArray(value)) return `[ ${value.map((v) => inspect(v, depth + 1)).join(', ')} ]`;
	if (value instanceof Map)
		return `Map(${value.size}) { ${[...value].map(([k, v]) => `${inspect(k, depth + 1)} => ${inspect(v, depth + 1)}`).join(', ')} }`;
	if (value instanceof Set) return `Set(${value.size}) { ${[...value].map((v) => inspect(v, depth + 1)).join(', ')} }`;
	if (value instanceof Date) return value.toISOString();
	const entries = Object.entries(value).map(([k, v]) => `${k}: ${inspect(v, depth + 1)}`);
	const name = value.constructor && value.constructor !== Object ? `${value.constructor.name} ` : '';
	return entries.length ? `${name}{ ${entries.join(', ')} }` : `${name}{}`;
};

const send = (type, args) => postMessage({ type, text: args.map((a) => inspect(a)).join(' ') });

console.log = console.info = console.debug = (...args) => send('log', args);
console.warn = (...args) => send('warn', args);
console.error = (...args) => send('error', args);
console.table = (data) => send('log', [data]);

self.onmessage = async ({ data: { code } }) => {
	try {
		// top-level await 를 쓸 수 있도록 async 함수 본문으로 실행
		const AsyncFunction = async function () {}.constructor;
		await new AsyncFunction(code)();
	} catch (err) {
		send('error', [err]);
	}
	postMessage({ type: 'done' });
};
