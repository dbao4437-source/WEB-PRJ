const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

async function until(check, label, timeout = 8000) {
  const started = Date.now();
  let lastError;
  while (Date.now() - started < timeout) {
    try {
      const result = await check();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await delay(75);
  }
  throw new Error(`Hết thời gian chờ: ${label}`, { cause: lastError });
}

exports.withEdge = async (run) => {
  const executable = process.env.TUTORCENTER_EDGE_PATH
    || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  await fs.access(executable);
  const profile = await fs.mkdtemp(path.join(tmpdir(), 'tutorcenter-edge-qa-'));
  const browser = spawn(executable, [
    '--headless=new', '--remote-debugging-port=0', '--no-first-run',
    '--no-default-browser-check', '--disable-background-networking',
    '--disable-component-update', '--disable-sync', '--disable-gpu',
    '--disable-software-rasterizer', '--in-process-gpu', '--window-size=1280,900',
    ...(process.env.TUTORCENTER_EDGE_LOCAL_ONLY === '1'
      ? ['--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']
      : []),
    `--user-data-dir=${profile}`, 'about:blank',
  ], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  let browserOutput = '';
  browser.stderr.on('data', (chunk) => { browserOutput = (browserOutput + chunk).slice(-2500); });
  let spawnError;
  browser.on('error', (error) => { spawnError = error; });
  let socket;
  let unexpectedDialog;
  const replies = new Map();
  let sequence = 0;

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    const timeout = setTimeout(() => {
      replies.delete(id);
      reject(new Error(`Edge không phản hồi lệnh ${method}`));
    }, 10000);
    replies.set(id, {
      resolve: (value) => { clearTimeout(timeout); resolve(value); },
      reject: (error) => { clearTimeout(timeout); reject(error); },
    });
    try {
      socket.send(JSON.stringify({ id, method, params }));
    } catch (error) {
      replies.get(id).reject(error);
      replies.delete(id);
    }
  });
  try {
    const port = await until(async () => {
      if (spawnError) throw spawnError;
      return Number((await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]);
    }, 'khởi chạy Edge', 12000);
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(5000) })).json();
    socket = new WebSocket(pages.find((page) => page.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
      socket.addEventListener('close', () => reject(new Error('Edge đã đóng kết nối.')), { once: true });
    });
    socket.addEventListener('close', () => {
      for (const reply of replies.values()) reply.reject(new Error('Edge đã đóng kết nối.'));
      replies.clear();
    });
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.method === 'Page.javascriptDialogOpening') {
        const allowed = /Xác nhận trung tâm đã nhận|Ghi nhận đã trả/.test(message.params.message);
        if (!allowed) unexpectedDialog = message.params.message;
        void send('Page.handleJavaScriptDialog', { accept: allowed }).catch(() => {});
      }
      const reply = replies.get(message.id);
      if (!reply) return;
      replies.delete(message.id);
      if (message.error) reply.reject(new Error(message.error.message));
      else reply.resolve(message.result);
    });
    await send('Page.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `{
      const originalFetch = window.fetch.bind(window);
      const prefix = 'http://localhost:5000';
      window.fetch = (input, options) => originalFetch(
        typeof input === 'string' && input.startsWith(prefix + '/api/')
          ? location.origin + input.slice(prefix.length) : input, options
      );
    }` });

    const evaluate = async (fn, ...args) => {
      const result = await send('Runtime.evaluate', {
        expression: `(${fn})(...${JSON.stringify(args)})`,
        returnByValue: true,
        awaitPromise: true,
      });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      assert.equal(unexpectedDialog, undefined);
      return result.result.value;
    };
    const waitForText = (selector, text) =>
      until(() => evaluate((query, content) => document.querySelector(query)?.innerText.includes(content), selector, text), text);
    const click = async (scope, name) => {
      await until(() => evaluate((selector, text) => {
        const button = [...(document.querySelector(selector)?.querySelectorAll('button') || [])]
          .find((item) => item.innerText.trim().startsWith(text) || item.getAttribute('aria-label') === text);
        if (!button || button.disabled) return false;
        button.click();
        return true;
      }, scope, name), name);
    };
    await run({ send, evaluate, waitForText, click, until });
  } catch (error) {
    if (browserOutput) console.error(browserOutput.trim());
    throw error;
  } finally {
    socket?.close();
    if (browser.pid && browser.exitCode === null && browser.signalCode === null) {
      const exited = once(browser, 'exit', { signal: AbortSignal.timeout(3000) }).catch(() => {});
      browser.kill();
      await exited;
    }
    await removeQaTemp(profile, 'tutorcenter-edge-qa-');
  }
};

async function removeQaTemp(directory, prefix) {
  const realRoot = await fs.realpath(tmpdir());
  const realDirectory = await fs.realpath(directory);
  assert.equal(path.dirname(realDirectory).toLowerCase(), realRoot.toLowerCase());
  assert.ok(path.basename(realDirectory).startsWith(prefix));
  await fs.rm(realDirectory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}

exports.removeQaTemp = removeQaTemp;
