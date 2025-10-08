const { test, expect } = require('@playwright/test');
const { spawn } = require('child_process');
let serverProc = null;

test.beforeAll(async () => {
  // start the Python Flask server
  serverProc = spawn('python3', ['server.py'], { cwd: process.cwd(), stdio: 'ignore' });
  // give the server a moment to start
  await new Promise(r => setTimeout(r, 1200));
});

test.afterAll(() => {
  if(serverProc) serverProc.kill();
});

test('search flow and UI interactions', async ({ page }) => {
  await page.goto('http://127.0.0.1:8001');
  await expect(page.locator('#cityInput')).toBeVisible();
  await expect(page.locator('#searchBtn')).toBeVisible();
  await expect(page.locator('#temperature')).toBeVisible();
  // enter a city and search (use a well-known city)
  await page.fill('#cityInput', 'London');
  await page.click('#searchBtn');
  // wait a little for network
  await page.waitForTimeout(1500);
  // temperature should be updated (not the placeholder --)
  await expect(page.locator('#temperature')).not.toHaveText('--');
  // toggle unit
  await page.click('#unitToggle');
  await page.waitForTimeout(300);
  // unit label should change
  await expect(page.locator('#unit')).toHaveText(/°/);
  // recent searches should contain London
  await expect(page.locator('.recent-list')).toContainText('London');
});
