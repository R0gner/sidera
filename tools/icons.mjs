/** node tools/icons.mjs: draws the icons for home screens from public/icon.svg. Only needed when that one changes. */
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PUBLIC = join(import.meta.dirname, '../public'), BACK = '#24375f';
const drawn = readFileSync(join(PUBLIC, 'icon.svg'), 'utf8');
/** Android and iOS cut the corners themselves: the ground goes to the edge. Android may leave no more than a circle of 80 %. */
const whole = (size) => drawn.replace(/<rect width="100" height="100" rx="22"[^>]*>/, `<rect width="100" height="100" fill="${BACK}"/><g transform="translate(50 50) scale(${size}) translate(-50 -50)">`).replace('</svg>', '</g></svg>');
const ICONS = [['icon-192.png', 192, drawn], ['icon-512.png', 512, drawn], ['icon-maskable.png', 512, whole(0.86)], ['apple-touch-icon.png', 180, whole(1)]];

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'chrome', args: ['--disable-gpu', '--render-node-override=/dev/null'] });
for (const [name, size, svg] of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  writeFileSync(join(PUBLIC, name), await page.screenshot({ omitBackground: true }));
  await page.close();
}
await browser.close();
