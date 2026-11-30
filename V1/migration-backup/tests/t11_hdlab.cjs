// HD-Vergleichslabor (?hdlab): Szenen, Modi, Bilder laden, Handy-Viewports (Regel 21).
const assert = require('node:assert');
module.exports = async ({ page, scratch, PORT }) => {
  await page.goto(`http://127.0.0.1:${PORT}/?hdlab`);
  await page.waitForSelector('#hdlab #hl-stage');
  const views = [['pc', 1920, 1080], ['quer', 915, 412], ['quer2', 844, 390], ['hoch', 390, 844]];
  for (const [name, w, h] of views) {
    await page.setViewportSize({ width: w, height: h });
    for (const id of ['shop', 'dungeon', 'hero', 'drone']) {
      await page.click(`[data-scene="${id}"]`);
      await page.waitForFunction(() => [...document.querySelectorAll('#hl-stage img')].every((i) => i.complete && i.naturalWidth > 0));
      const info = await page.evaluate(() => {
        const st = document.getElementById('hl-stage').getBoundingClientRect();
        const bar = document.querySelector('#hdlab .hl-bar').getBoundingClientRect();
        const btns = [...document.querySelectorAll('#hdlab button')].map((b) => b.getBoundingClientRect());
        return { w: st.width, h: st.height, barRight: bar.right, vw: window.innerWidth, minBtn: Math.min(...btns.map((b) => Math.min(b.width, b.height))), over: btns.some((b) => b.right > window.innerWidth + 1) };
      });
      assert.ok(info.w > 100 && info.h > 100, `Stage sichtbar (${name}/${id})`);
      assert.ok(info.minBtn >= 34, `Touch-Flächen ≥ 34 px (${name}/${id}): ${info.minBtn}`);
      assert.ok(!info.over, `Knöpfe nicht abgeschnitten (${name}/${id})`);
    }
  }
  await page.setViewportSize({ width: 1920, height: 1080 });
  for (const m of ['old', 'new', 'split', 'blink']) {
    await page.click(`[data-mode="${m}"]`);
    await page.click('[data-scene="shop"]');
    await page.screenshot({ path: `${scratch}/hdlab_${m}.png` });
  }
  await page.click('[data-mode="split"]');
  const newW = await page.evaluate(() => document.querySelector('#hl-stage img.hl-new').naturalWidth);
  assert.strictEqual(newW, 3840, 'NEU-Laden ist 3840 px breit');
  await page.keyboard.press('3');
  assert.strictEqual(await page.evaluate(() => document.querySelector('[data-scene="hero"]').classList.contains('on')), true, 'Taste 3 = Astronaut');
  await page.screenshot({ path: `${scratch}/hdlab_hero_pc.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => [...document.querySelectorAll('#hl-stage img')].every((i) => i.complete && i.naturalWidth > 0));
  const spr = await page.evaluate(() => [...document.querySelectorAll('#hl-stage img')].map((i) => { const r = i.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  assert.ok(spr.every(([w, h]) => w > 10 && h > 10), 'Figuren-Bilder sichtbar: ' + JSON.stringify(spr));
  await page.screenshot({ path: `${scratch}/hdlab_hoch.png` });
};
