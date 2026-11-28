// 블로그 코드 블록의 Python 을 Pyodide(WebAssembly 로 만든 CPython)로 실행한다.
// 처음 실행할 때 Pyodide(약 10MB)를 CDN 에서 내려받고, 이후에는 재사용한다.

const PYODIDE_VERSION = '314.0.8';
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

// Pyodide 314 부터는 module worker 만 지원 → new Worker(url, { type: 'module' }) 로 띄움
const pyodideReady = import(`${INDEX_URL}pyodide.mjs`)
	.then(({ loadPyodide }) => loadPyodide({ indexURL: INDEX_URL }))
	.then((pyodide) => {
		pyodide.setStdout({ batched: (text) => postMessage({ type: 'log', text }) });
		pyodide.setStderr({ batched: (text) => postMessage({ type: 'error', text }) });
		return pyodide;
	});

self.onmessage = async ({ data: { code } }) => {
	let pyodide;
	try {
		pyodide = await pyodideReady;
	} catch (err) {
		postMessage({ type: 'error', text: `Pyodide 를 불러오지 못했습니다: ${err.message}` });
		postMessage({ type: 'done' });
		return;
	}
	// 실행할 때마다 새 전역 네임스페이스 (이전 실행의 변수가 남지 않게)
	const globals = pyodide.globals.get('dict')();
	try {
		// import numpy 같은 패키지는 자동으로 내려받음
		await pyodide.loadPackagesFromImports(code, {
			messageCallback: (msg) => postMessage({ type: 'info', text: msg }),
		});
		// 여기서부터 페이지 쪽 실행 시간 제한이 시작됨
		postMessage({ type: 'ready' });
		await pyodide.runPythonAsync(code, { globals });
	} catch (err) {
		postMessage({ type: 'error', text: String(err.message ?? err) });
	} finally {
		globals.destroy();
	}
	postMessage({ type: 'done' });
};
