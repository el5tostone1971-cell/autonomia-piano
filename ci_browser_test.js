const { chromium } = require('playwright');
const { spawn } = require('node:child_process');

(async () => {
  const server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: '10000' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let serverOutput = '';
  server.stdout.on('data', chunk => { serverOutput += chunk.toString(); });
  server.stderr.on('data', chunk => { serverOutput += chunk.toString(); });
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      try {
        const response = await fetch('http://127.0.0.1:10000/api/v1/health');
        if (response.ok) { ready = true; break; }
      } catch (_) {}
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    if (!ready) throw new Error('El servidor local no inició. ' + serverOutput);

    browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.stack || error.message));
    await page.goto('http://127.0.0.1:10000/?autonomia-test=1', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => Array.isArray(window.__TEST_RESULTS), null, { timeout: 180000 });
    const results = await page.evaluate(() => window.__TEST_RESULTS);
    const output = await page.locator('#results').innerText();
    process.stdout.write(output + '\n');
    if (pageErrors.length) process.stderr.write('ERRORES JS NO CAPTURADOS:\n' + pageErrors.join('\n') + '\n');
    const failures = results.filter(result => !result.ok);
    if (failures.length || pageErrors.length) process.exitCode = 1;
    else process.stdout.write('BATERÍA COMPLETA: ' + results.length + ' pruebas aprobadas.\n');
  } catch (error) {
    process.stderr.write((error.stack || error.message) + '\n' + serverOutput);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
})();
