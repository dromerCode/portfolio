// Genera site/assets/cv/cv-{es,en}.pdf a partir de tools/cv/cv-{es,en}.html.
// Uso: tools/make-cv.sh (busca playwright en el global de ~/.local).
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const lang of ['es', 'en']) {
    await page.goto(`http://localhost:8766/tools/cv/cv-${lang}.html`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    await page.pdf({ path: path.join(root, `site/assets/cv/cv-${lang}.pdf`), format: 'A4', printBackground: true, preferCSSPageSize: true });
    console.log(`site/assets/cv/cv-${lang}.pdf generado`);
  }
  await browser.close();
})();
