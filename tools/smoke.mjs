import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ base: '/satlab/', preview: { host: '127.0.0.1', port: 4182, strictPort: true } });
const url = server.resolvedUrls.local[0];
const issues = [];
const report = data => process.stdout.write(JSON.stringify(data) + '\n');
const sizes = [[1440, 900], [1024, 768], [768, 1024], [390, 844], [844, 390], [320, 568], [568, 320]];

function monitor(page) {
  page.on('pageerror', error => issues.push(error.message));
  page.on('console', msg => {
    if (msg.type() === 'error' || msg.text().includes('WebGL: INVALID')) issues.push(msg.text());
  });
  page.on('response', response => {
    if (!response.ok() || !response.url().startsWith(url)) issues.push(response.url());
  });
}

async function load(page) {
  monitor(page);
  await page.goto(url);
  await page.waitForSelector('body[data-ready="true"]');
  await page.evaluate(() => document.fonts.ready);
}

async function frames(page, count = 3) {
  await page.evaluate(n => new Promise(resolve => {
    function next() {
      if (--n <= 0) resolve();
      else requestAnimationFrame(next);
    }
    requestAnimationFrame(next);
  }), count);
}

async function layout(page) {
  for (const [width,height] of sizes) {
    await page.setViewportSize({ width,height });
    await frames(page);
    for (const open of [false,true]) {
      if ((await page.getAttribute('#toggle','aria-expanded')) !== String(open)) await page.click('#toggle');
      await frames(page);
      const problems = await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        const overlaps = (a,b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const ids = ['h1', '.focus', 'nav', '#panel', '.zoom', '#time'].filter(id => rect(id).width);
        const failed = [];
        for (const [index, id] of ids.entries()) {
          const box = rect(id);
          if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1) failed.push(id);
          for (const other of ids.slice(index + 1)) {
            if (overlaps(box,rect(other))) failed.push(id + ' vs ' + other);
          }
        }
        const area = rect('#space');
        if (area.width < 100 || area.height < 85) failed.push('camera ' + area.width + 'x' + area.height);
        if (document.documentElement.scrollWidth > innerWidth) failed.push('overflow');
        if (innerWidth >= 768 && innerHeight >= 720 && rect('#advanced').bottom > rect('#panel').bottom + 1) failed.push('details clipped');
        return failed;
      });
      assert.deepEqual(problems, [], width + '×' + height + ' open=' + open + ' ' + problems);
    }
    report({ width,height,layout:'ok' });
  }
}

async function controls(page) {
  await page.setViewportSize({width:1440,height:900});
  await frames(page);
  await page.click('#pause');
  await page.click('#restart');
  assert.equal(await page.textContent('#elapsed'), '00:00:00');
  await page.fill('#heightExact','400');
  await page.fill('#inclinationExact','120');
  assert.equal(await page.textContent('#velocity'), '7,67');
  assert.equal(await page.textContent('#period'), '92,4');
  assert.equal(await page.inputValue('#inclination'), '120');
  await page.locator('#height').press('ArrowRight');
  assert.equal(await page.inputValue('#heightExact'), '401');
  await page.locator('#inclination').press('ArrowLeft');
  assert.equal(await page.inputValue('#inclinationExact'), '119.9');
  await page.fill('#heightExact','-2');
  await page.locator('#heightExact').blur();
  assert.equal(await page.inputValue('#heightExact'), '401');
  for (const speed of [1,10,60,300,1000]) {
    const button = '[data-speed="' + speed + '"]';
    await page.click(button);
    assert.equal(await page.getAttribute(button,'aria-pressed'),'true');
    assert.equal(await page.inputValue('#rate'),String(speed));
  }
  assert.equal(await page.textContent('#elapsed'), '00:00:00');
  await page.click('#pause');
  await page.waitForFunction(() => document.querySelector('#elapsed').textContent !== '00:00:00');
  await page.locator('#satlab-canvas').press('Space');
  assert.equal(await page.getAttribute('#pause','aria-label'), 'Lanjutkan');
  await page.click('summary');
  await page.waitForFunction(() => document.getElementById('position').textContent.includes('·'));
  await page.waitForFunction(() => document.getElementById('val-fps').textContent.includes('fps'));
  await page.click('summary');
  await page.click('[data-focus=satellite]');
  assert.equal(await page.getAttribute('[data-focus=satellite]','aria-pressed'),'true');
  await page.click('#reset');
  assert.equal(await page.getAttribute('[data-focus=earth]','aria-pressed'),'true');
  const shot = () => page.screenshot({clip:{x:670,y:300,width:300,height:280}});
  await frames(page);
  const a = await shot();
  await page.click('#in');
  await frames(page);
  assert.ok(!a.equals(await shot()), 'zoom');
  await page.click('#out');
  await page.mouse.move(780,400);
  await page.mouse.down();
  await page.mouse.move(920,330,{steps:8});
  await page.mouse.up();
  assert.ok(!a.equals(await shot()), 'drag');
  await page.keyboard.press('c');
  assert.equal(await page.getAttribute('[data-focus=satellite]','aria-pressed'),'true');
  await page.keyboard.press('r');
  await page.keyboard.press('ArrowLeft');
  await page.click('#help');
  assert.ok(await page.isVisible('dialog'));
  await page.keyboard.press('Escape');
  assert.ok(!await page.isVisible('dialog'));
  if (await page.isVisible('#screen')) {
    await page.click('#screen');
    await page.waitForFunction(() => !!document.fullscreenElement);
    await page.click('#screen');
    await page.waitForFunction(() => !document.fullscreenElement);
  }
  await page.click('#layers');
  for (const box of await page.locator('#options input').all()) {
    const checked = await box.isChecked();
    await box.click();
    await frames(page);
    assert.equal(await box.isChecked(), !checked);
    await box.click();
  }
  for (const value of ['low','high','auto']) {
    await page.selectOption('#quality', value);
    await frames(page);
    const width = await page.evaluate(() => document.querySelector('canvas').width);
    if (value === 'auto') assert.ok(width >= 1152 && width <= 1440, 'adaptive DPR bounds');
    else assert.equal(width, value === 'low' ? 1152 : 1440, value);
  }
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:390,height:844});
  await page.selectOption('#rate','60');
  assert.equal(await page.getAttribute('[data-speed="60"]','aria-pressed'),'true');
  await page.tap('#toggle');
  assert.equal(await page.getAttribute('#toggle', 'aria-expanded'), 'true');
  await page.tap('#toggle');
  await page.click('#reset');
  await frames(page, 10);
  const touch = await page.context().newCDPSession(page);
  const center = () => page.screenshot({ clip: { x: 118, y: 275, width: 170, height: 170 } });
  const before = await center();
  const twoPoints = distance => [1, -1].map((direction, id) => ({
    id, x: 195 + direction * distance, y: 350,
  }));
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: twoPoints(40) });
  for (const distance of [60,80,100]) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: twoPoints(distance) });
  }
  await touch.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
  await touch.detach();
  await frames(page);
  assert.ok(!before.equals(await center()), 'pinch');
  report({ controls:'ok', pinch:'ok' });
}

function trackResources() {
  const proto = WebGL2RenderingContext.prototype;
  window.counts = {};
  for (const name of ['Texture','Buffer','Program','VertexArray','Framebuffer']) {
    window.counts[name] = 0;
    for (const [verb,value] of [['create',1],['delete',-1]]) {
      const original = proto[verb + name];
      proto[verb + name] = function (...args) {
        window.counts[name] += value;
        return original.apply(this,args);
      };
    }
  }
}

async function lifecycle(page) {
  await page.setViewportSize({width:1440,height:900});
  await frames(page);
  const counts = () => page.evaluate(() => window.counts);
  const cycle = async () => {
    await page.evaluate(() => {
      document.querySelector('[name=wire]').click();
      document.querySelector('[name=vector]').click();
      document.querySelector('[data-focus=satellite]').click();
      const slider = document.getElementById('height');
      slider.value = '36000';
      slider.dispatchEvent(new Event('input'));
    });
    await frames(page);
    await page.evaluate(() => {
      document.querySelector('[name=wire]').click();
      document.querySelector('[name=vector]').click();
      document.querySelector('[data-focus=earth]').click();
      const slider = document.getElementById('height');
      slider.value = '200';
      slider.dispatchEvent(new Event('input'));
    });
    await frames(page);
  };
  await cycle();
  const previous = await counts();
  for (let i=0; i<10; i++) await cycle();
  const after = await counts();
  assert.deepEqual(after, previous);
  report({ resourceCounts: after });
  const supported = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    window.extension = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
    if (!window.extension) return false;
    window.extension.loseContext();
    return true;
  });
  if (supported) {
    await page.waitForSelector('#status:not([hidden])');
    await page.evaluate(() => window.extension.restoreContext());
    await page.waitForSelector('#status[hidden]', {state:'attached'});
    await frames(page);
    await page.click('#pause');
    const elapsed = await page.textContent('#elapsed');
    await page.waitForFunction(t => document.getElementById('elapsed').textContent !== t, elapsed);
    report({contextRestored:true});
  }
}

let browser;
try {
  browser = await chromium.launch({ channel:process.env.CHROME_CHANNEL || 'chrome', args:['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce',hasTouch:true});
  await page.addInitScript(trackResources);
  await load(page);
  await layout(page);
  await controls(page);
  await lifecycle(page);
  await page.close();
  const teardown = await browser.newPage();
  await teardown.addInitScript(trackResources);
  await load(teardown);
  await frames(teardown);
  const released = await teardown.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', {persisted:false}));
    return window.counts;
  });
  report({ released });
  // Three r170 keeps one internal fallback texture for each of four GL targets.
  assert.equal(released.Texture, 4);
  assert.equal(released.Program, 0);
  assert.equal(released.Buffer, 0);
  assert.equal(released.VertexArray, 0);
  await teardown.close();
  const fallback = await browser.newPage();
  monitor(fallback);
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : original.call(this, type, ...args);
    };
  });
  await fallback.goto(url);
  await fallback.getByText(/WebGL 2 tidak tersedia/).waitFor();
  assert.ok(await fallback.isVisible('#status button'));
  assert.deepEqual([...new Set(issues)], []);
  report({ fallback:true, errors:issues, url });
} finally {
  await browser?.close();
  await server.close();
}
