import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { createApp } from '../backend/dist/app.js';
import { seedDatabase } from '../backend/dist/seed.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const SCREENSHOTS_DIR = path.join(ROOT_DIR, 'docs', 'screenshots');
fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

function findBrowserExecutable() {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

async function waitForHttp(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eventhub-e2e-'));
  const dbPath = path.join(tempDir, 'e2e.db');
  const apiPort = 4105;
  const webPort = 5179;
  const webUrl = `http://127.0.0.1:${webPort}`;

  const appCtx = createApp({
    databasePath: dbPath,
    jwtSecret: 'e2e-verification-secret',
    corsOrigin: webUrl
  });
  await seedDatabase(appCtx);

  const apiServer = await new Promise((resolve) => {
    const srv = appCtx.app.listen(apiPort, '127.0.0.1', () => resolve(srv));
  });
  console.log(`[E2E] API listening on http://127.0.0.1:${apiPort}`);

  const viteBin = path.join(ROOT_DIR, 'frontend', 'node_modules', 'vite', 'bin', 'vite.js');
  const viteProc = spawn(
    process.execPath,
    [viteBin, '--host', '127.0.0.1', '--port', String(webPort), '--strictPort'],
    {
      cwd: path.join(ROOT_DIR, 'frontend'),
      env: {
        ...process.env,
        VITE_API_PROXY_TARGET: `http://127.0.0.1:${apiPort}`
      },
      stdio: 'pipe'
    }
  );

  let browser;
  try {
    await waitForHttp(webUrl);
    console.log(`[E2E] Vite ready on ${webUrl}`);

    const executablePath = findBrowserExecutable();
    console.log(`[E2E] Launching browser: ${executablePath ?? 'default'}`);
    browser = await chromium.launch({
      ...(executablePath ? { executablePath } : {}),
      headless: true
    });

    const context = await browser.newContext({
      viewport: { width: 1440, height: 920 },
      colorScheme: 'dark'
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);

    const errors = [];
    page.on('pageerror', (err) => errors.push(`PageError: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`ConsoleError (${msg.location()?.url ?? 'unknown'}): ${msg.text()}`);
      }
    });

    // 1. Auth Page screenshot & login as Demo Member
    await page.goto(webUrl, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /demo member/i }).waitFor();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '01-auth-page.png'), fullPage: false });
    console.log('[E2E] Captured 01-auth-page.png');

    await page.getByRole('button', { name: /demo member/i }).click();
    await page.getByRole('heading', { name: /upcoming events/i }).waitFor();
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, '02-events-dashboard.png'),
      fullPage: false
    });
    console.log('[E2E] Captured 02-events-dashboard.png');

    // 2. Verify Sold Out button is disabled on Championship Finals
    const soldOutBtn = page.getByRole('button', { name: /championship finals is sold out/i });
    assert.equal(await soldOutBtn.isDisabled(), true, 'Sold out event button must be disabled');

    // 3. Test Search, Category Filter & India / Outside India Region Filter
    await page.getByRole('button', { name: /^in india$/i }).click();
    await page.getByText('Arijit & Symphony Unplugged Night').first().waitFor();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, '02b-india-events-filter.png'),
      fullPage: false
    });
    console.log('[E2E] Captured 02b-india-events-filter.png');

    await page.getByRole('button', { name: /^outside india$/i }).click();
    await page.getByText('Premier League Championship Finals').first().waitFor();
    await page.waitForTimeout(250);

    await page.getByRole('button', { name: /^all regions$/i }).click();
    await page.waitForTimeout(250);

    await page.getByRole('button', { name: /^concert$/i }).click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: /all categories/i }).click();
    await page.waitForTimeout(300);

    // 4. Open Booking Modal, select 2 tickets, capture modal & confirmed pass
    await page.getByRole('button', { name: /book tickets for midnight pulse electronic tour/i }).click();
    await page.getByRole('button', { name: /increase tickets/i }).click();
    await page.waitForTimeout(200);
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, '03-booking-modal.png'),
      fullPage: false
    });
    console.log('[E2E] Captured 03-booking-modal.png');

    await page.getByRole('button', { name: /confirm booking/i }).click();
    await page.getByRole('heading', { name: /booking confirmed/i }).waitFor();
    await page.waitForTimeout(250);
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, '04-booking-confirmed.png'),
      fullPage: false
    });
    console.log('[E2E] Captured 04-booking-confirmed.png');

    // 5. Navigate to My Bookings, inspect E-Ticket Pass, and cancel one booking
    await page.getByRole('button', { name: /view my bookings/i }).click();
    await page.getByRole('heading', { name: /^my bookings$/i }).waitFor();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, '05-my-bookings.png'),
      fullPage: false
    });
    console.log('[E2E] Captured 05-my-bookings.png');

    await page.getByRole('button', { name: /view e-ticket/i }).first().click();
    await page.getByText(/digital event pass/i).waitFor();
    await page.waitForTimeout(200);
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, '06-ticket-pass.png'),
      fullPage: false
    });
    console.log('[E2E] Captured 06-ticket-pass.png');
    await page.getByRole('button', { name: /^done$/i }).click();

    await page.getByRole('button', { name: /cancel booking/i }).first().click();
    await page.getByRole('button', { name: /yes, cancel tickets/i }).click();
    await page.waitForTimeout(400);

    // 6. Sign out and log in as Demo Admin
    await page.getByRole('button', { name: /sign out/i }).click();
    await page.getByRole('button', { name: /demo admin/i }).click();
    await page.getByRole('button', { name: /admin console/i }).click();
    await page.getByRole('heading', { name: /admin console/i }).waitFor();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, '07-admin-console.png'),
      fullPage: false
    });
    console.log('[E2E] Captured 07-admin-console.png');

    // 7. Create a new event & add seats as Admin, then verify persistence across reload
    await page.getByRole('button', { name: /create event/i }).click();
    await page.getByLabel(/event code/i).fill('E2E-LIVE-99');
    await page.getByLabel(/event name/i).fill('Playwright Verification Live');
    await page.getByLabel(/venue/i).fill('Verification Dome');
    await page.getByRole('button', { name: /^publish event$/i }).click();
    await page.getByText('E2E-LIVE-99').waitFor();

    await page.getByRole('button', { name: /add seats for playwright verification live/i }).click();
    await page.getByRole('button', { name: /\+50/i }).click();
    await page.getByRole('button', { name: /apply seat top-up/i }).click();
    await page.waitForTimeout(300);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /admin console/i }).click();
    await page.getByText('E2E-LIVE-99').waitFor();

    // 8. Capture Light Mode Dashboard view too
    await page.getByRole('button', { name: /^discover$/i }).click();
    await page.getByRole('button', { name: /switch to light theme/i }).click();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, '08-dashboard-light.png'),
      fullPage: false
    });
    console.log('[E2E] Captured 08-dashboard-light.png');

    assert.equal(errors.length, 0, `Unexpected browser errors:\n${errors.join('\n')}`);
    console.log('E2E browser verification PASSED with 0 errors and 9 screenshots saved.');
  } finally {
    try {
      viteProc.kill('SIGKILL');
    } catch {}
    try {
      apiServer.closeAllConnections?.();
      apiServer.close();
    } catch {}
    try {
      appCtx.db.close();
    } catch {}
    await Promise.race([browser?.close(), new Promise((r) => setTimeout(r, 2000))]);
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('E2E verification FAILED:', err);
    process.exit(1);
  });
