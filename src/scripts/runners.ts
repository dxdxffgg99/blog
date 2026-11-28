// 코드 블록 실행기
//   js      — Web Worker (브라우저 안)
//   python  — Pyodide (브라우저 안, WebAssembly)
//   c, java — Wandbox 온라인 컴파일러 API (코드가 wandbox.org 로 전송됨)

export type Lang = 'js' | 'python' | 'c' | 'java';

export const LANG_ALIASES: Record<string, Lang> = {
	js: 'js',
	javascript: 'js',
	mjs: 'js',
	py: 'python',
	python: 'python',
	c: 'c',
	java: 'java',
};

export interface IO {
	/** 한 줄 출력 (type: log | info | warn | error) */
	print(type: string, text: string): void;
	/** 이어 붙이는 출력 (터미널처럼) */
	stream(text: string): void;
	/** 상태 표시 (빈 문자열이면 지움) */
	status(text: string): void;
}

/** 끝나면 출력 맨 아래에 붙일 메시지를 돌려준다 */
type Runner = (code: string, io: IO, signal: AbortSignal) => Promise<string>;

export class RunTimeout extends Error {
	override name = 'RunTimeout';
	constructor(seconds: number) {
		super(`시간 초과 (${seconds}초) — 실행을 중단했습니다`);
	}
}
const aborted = () => new DOMException('중지됨', 'AbortError');

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const elapsed = (start: number) => `완료 (${Math.round(performance.now() - start)}ms)`;

// ---------------------------------------------------------------- JavaScript
const runJs: Runner = (code, io, signal) =>
	new Promise((resolve, reject) => {
		const worker = new Worker(`${BASE}runners/js-worker.js`);
		const start = performance.now();
		const stop = (err?: Error) => {
			clearTimeout(timer);
			worker.terminate();
			if (err) reject(err);
			else resolve(elapsed(start));
		};
		const timer = setTimeout(() => stop(new RunTimeout(5)), 5000);
		signal.addEventListener('abort', () => stop(aborted()), { once: true });
		worker.onmessage = ({ data }) => (data.type === 'done' ? stop() : io.print(data.type, data.text));
		worker.onerror = (e) => (e.preventDefault(), stop(new Error(e.message || '실행기를 불러오지 못했습니다')));
		io.status('실행 중…');
		worker.postMessage({ code });
	});

// ---------------------------------------------------------------- Python
let pyWorker: Worker | null = null;
let pyLoaded = false;

const runPython: Runner = (code, io, signal) =>
	new Promise((resolve, reject) => {
		pyWorker ??= new Worker(`${BASE}runners/python-worker.js`, { type: 'module' });
		const worker = pyWorker;
		let start = performance.now();
		let timer: ReturnType<typeof setTimeout> | undefined;

		const stop = (err?: Error, kill = false) => {
			clearTimeout(timer);
			worker.onmessage = worker.onerror = null;
			if (kill) {
				// 무한 루프 등은 worker 를 버리는 수밖에 없음 (다음 실행 때 다시 불러옴)
				worker.terminate();
				pyWorker = null;
				pyLoaded = false;
			}
			if (err) reject(err);
			else resolve(elapsed(start));
		};
		signal.addEventListener('abort', () => stop(aborted(), true), { once: true });

		worker.onmessage = ({ data }) => {
			if (data.type === 'ready') {
				pyLoaded = true;
				io.status('실행 중…');
				start = performance.now();
				timer = setTimeout(() => stop(new RunTimeout(10), true), 10000);
			} else if (data.type === 'done') stop();
			else io.print(data.type, data.text);
		};
		worker.onerror = (e) => (e.preventDefault(), stop(new Error(e.message || 'Python 을 불러오지 못했습니다'), true));

		io.status(pyLoaded ? '실행 중…' : 'Python 불러오는 중… (처음 한 번만, 약 10MB)');
		worker.postMessage({ code });
	});

// ---------------------------------------------------------------- C / Java (Wandbox)
const WANDBOX_COMPILER = { c: 'gcc-13.2.0-c', java: 'openjdk-jdk-22+36' } as const;
/** 초. Wandbox 는 붐비면 Java 컴파일에 20초 넘게 걸리기도 함 */
const WANDBOX_TIMEOUT = 90;

interface WandboxResult {
	status?: string;
	signal?: string;
	compiler_output?: string;
	compiler_error?: string;
	program_output?: string;
	program_error?: string;
}

const isBusyError = (r: WandboxResult) =>
	/Resource temporarily unavailable|EAGAIN|Out of system resources|OCI runtime/.test(
		`${r.compiler_output}${r.compiler_error}${r.program_error}`,
	);

const runWandbox =
	(lang: 'c' | 'java'): Runner =>
	async (code, io, signal) => {
		// Wandbox 는 소스를 prog.java 로 저장하므로 최상위 public class 의 public 을 뗀다
		const source =
			lang === 'java'
				? code.replace(/^(\s*)public\s+((?:final\s+|abstract\s+|sealed\s+)*(?:class|interface|enum|record)\s)/gm, '$1$2')
				: code;
		const start = performance.now();
		io.status('컴파일·실행 중… (wandbox.org)');

		let result: WandboxResult = {};
		for (let attempt = 0; attempt < 3; attempt++) {
			const res = await fetch('https://wandbox.org/api/compile.json', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ code: source, compiler: WANDBOX_COMPILER[lang] }),
				signal: AbortSignal.any([signal, AbortSignal.timeout(WANDBOX_TIMEOUT * 1000)]),
			}).catch((err: Error) => {
				if (signal.aborted) throw aborted();
				if (err.name === 'TimeoutError') throw new RunTimeout(WANDBOX_TIMEOUT);
				throw new Error(`컴파일 서버에 연결하지 못했습니다 (${err.message})`);
			});
			if (!res.ok) throw new Error(`컴파일 서버 오류 (HTTP ${res.status})`);
			result = await res.json();
			// 서버가 바쁠 때 가끔 나는 오류는 잠깐 뒤 다시 시도
			if (!isBusyError(result)) break;
			io.status('서버가 바빠서 다시 시도하는 중…');
			await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
		}

		if (result.compiler_error) io.print('warn', result.compiler_error.trimEnd());
		if (result.program_output) io.print('log', result.program_output.replace(/\n$/, ''));
		if (result.program_error) io.print('error', result.program_error.trimEnd());

		const ms = Math.round(performance.now() - start);
		if (result.signal) return `종료: ${result.signal} (${ms}ms)`;
		if (result.status && result.status !== '0') return `종료 코드 ${result.status} (${ms}ms)`;
		return `완료 (${ms}ms, 네트워크 포함)`;
	};

export const RUNNERS: Record<Lang, Runner> = {
	js: runJs,
	python: runPython,
	c: runWandbox('c'),
	java: runWandbox('java'),
};
