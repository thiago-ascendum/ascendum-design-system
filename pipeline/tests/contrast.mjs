// Sample the built stories offline. Only flat, opaque colours can be measured here.
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

function luminance(rgb) {
  const channels = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(rgb);
  assert(channels, 'Expected opaque RGB, got ' + rgb);
  const [r, g, b] = channels.slice(1).map(v => v / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const root = path.resolve('dist');
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
try {
  for (const theme of ['light', 'dark']) {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
      if (url.host !== 'test.local' || !file.startsWith(root + path.sep)) return route.abort();
      return route.fulfill({ path: file }).catch(() => route.abort());
    });
    async function story(id, selector) {
      await page.mouse.move(0, 0);
      await page.goto('http://test.local/iframe.html?viewMode=story&id=components-' + id + '&globals=theme:' + theme,
        { waitUntil: 'domcontentloaded' });
      const node = page.locator('#storybook-root ' + selector);
      await node.waitFor({ state: 'visible' });
      await page.waitForFunction(t => document.documentElement.dataset.theme === t, theme);
      return node;
    }
    async function check(node, label, property = 'color', pseudo = null) {
      const [fg, bg] = await node.evaluate(async (el, { property, pseudo }) => {
        await new Promise(requestAnimationFrame);
        await Promise.all(el.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished));
        const style = getComputedStyle(el, pseudo);
        if (style.opacity !== '1' || (pseudo === '::placeholder' && !el.matches(':placeholder-shown')) ||
            (pseudo === '::before' && style.content === 'none') ||
            (property === 'outlineColor' && style.outlineStyle === 'none') ||
            (property === 'borderTopColor' && style.borderTopStyle === 'none')) {
          throw Error('Missing or translucent indicator');
        }
        let bg;
        for (let n = el; n; n = n.parentElement) {
          const s = getComputedStyle(n);
          if (s.opacity !== '1') throw Error('Translucent ancestor');
          if (bg || (n === el && (property === 'outlineColor' || (property === 'backgroundColor' && !pseudo)))) continue;
          if (s.backgroundImage !== 'none') throw Error('Non-flat background');
          if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') bg = s.backgroundColor;
        }
        return [style[property], bg];
      }, { property, pseudo });
      const [lo, hi] = [fg, bg].map(luminance).sort((a, b) => a - b);
      const ratio = (hi + 0.05) / (lo + 0.05);
      const minimum = property === 'color' ? 4.5 : 3;
      console.log(theme, label, ratio.toFixed(3));
      assert(ratio >= minimum, theme + ' ' + label + ' needs ' + minimum + ':1, got ' + fg + ' on ' + bg);
    }
    const button = await story('button--solid', '.ds-button');
    await check(button, 'Button');
    await button.hover();
    await check(button, 'Button hover');
    const input = await story('input--default', '.ds-input');
    await check(input, 'Input border', 'borderTopColor');
    await check(input, 'Placeholder', 'color', '::placeholder');
    await page.keyboard.press('Tab');
    await input.focus();
    await check(input, 'Focus', 'outlineColor');
    await check(await story('slider--default', '.ds-slider__track'), 'Slider track', 'backgroundColor');
    await check(await story('table-row--selected', '.ds-table-row'), 'Selection', 'backgroundColor', '::before');
    await check(await story('form-field--error', '.ds-form-field__message'), 'Error message');
    await check(await story('alert--error', '.ds-alert__text'), 'Alert');
    for (const width of [360, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('http://test.local/iframe.html?viewMode=story&id=patterns-project-name--preview&globals=theme:' + theme,
        { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(t => document.documentElement.dataset.theme === t, theme);
      const form = page.getByRole('form', { name: 'Project details' });
      const field = form.getByRole('textbox', { name: 'Project name' });
      const submit = form.getByRole('button', { name: 'Preview project' });
      await field.waitFor();
      await page.evaluate(() => document.fonts.ready);
      const top = (await submit.boundingBox()).y;
      await submit.click();
      await form.getByText('Enter a project name.').waitFor();
      assert.equal(await field.getAttribute('aria-invalid'), 'true');
      assert(await field.evaluate(el => el === document.activeElement));
      assert.equal((await submit.boundingBox()).y, top);
      await check(form.locator('.project-name__help'), 'Validation at ' + width);
      await field.fill('Project Atlas');
      await field.press('Enter');
      await form.getByText('Preview ready').waitFor();
      assert.equal(await form.locator('strong').textContent(), 'Project Atlas');
      assert.equal(await field.getAttribute('aria-invalid'), null);
      await field.fill('A'.repeat(100));
      await field.press('Enter');
      await form.getByText('A'.repeat(100)).waitFor();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.close();
  }
} finally {
  await browser.close();
}
