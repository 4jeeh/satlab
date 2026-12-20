import { chromium } from 'playwright-core';
import { preview } from 'vite';

const baseline = process.argv[2];
const server = await preview({
  build: { outDir: baseline || 'dist' },
  preview: { host: '127.0.0.1', port: 4183, strictPort: true },
});

async function measure(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto(server.resolvedUrls.local[0]);
  if (!baseline) await page.waitForSelector('body[data-ready=true]');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => {
      let frames = 0;
      function warm() {
        if (++frames >= 10) resolve();
        else requestAnimationFrame(warm);
      }
      requestAnimationFrame(warm);
    });
  });
  const stats = await page.evaluate(async () => {
    const gl = document.querySelector('canvas').getContext('webgl2');
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null;
    function heap() {
      window.gc();
      return Math.round(performance.memory.usedJSHeapSize / 1024);
    }
    const startKiB = heap();
    const times = [];
    await new Promise(resolve => {
      function frame(timestamp) {
        times.push(timestamp);
        if (timestamp - times[0] >= 5000) resolve();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    const endKiB = heap();
    const meanMs = (times.at(-1) - times[0]) / (times.length - 1);
    const intervals = times.slice(1).map((t, i) => t - times[i]).sort((a,b) => a - b);
    const p95 = intervals[Math.ceil(.95 * intervals.length) - 1];
    return {
      gpu, fps: +(1000 / meanMs).toFixed(2), p95: +p95.toFixed(2),
      startKiB, endKiB, frames: intervals.length, slow: intervals.filter(ms => ms > 20).length,
    };
  });
  await page.close();
  process.stdout.write(JSON.stringify({ width, height, ...stats }) + '\n');
}

let browser;
try {
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'],
  });
  await measure(browser,1440,900);
  await measure(browser,390,844);
} finally {
  await browser?.close();
  await server.close();
}
