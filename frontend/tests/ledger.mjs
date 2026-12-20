import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import next from 'next';

// Invoked only by the disposable database fixture. Forward browser requests to its real API.
export async function ledgerBrowser({ port, shop, owner, staff, a, b }) {
  const app = next({ dev: false, dir: fileURLToPath(new URL('../', import.meta.url)) });
  await app.prepare();
  const server = createServer(app.getRequestHandler()).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || 'chrome',
      headless: true,
    });
    async function open(id, token, path) {
      const page = await browser.newPage({
        viewport: { width: 375, height: 800 },
        serviceWorkers: 'block',
      });
      page.setDefaultTimeout(10000);
      await page.route('**/*', async (route) => {
        const req = route.request(),
          target = new URL(req.url());
        if (target.origin === url) return route.continue();
        if (target.origin !== 'http://localhost:4000' || !target.pathname.startsWith('/api/v1/'))
          return route.abort();
        const response = await route.fetch({
          url: 'http://127.0.0.1:' + port + target.pathname + target.search,
          maxRedirects: 0,
        });
        await route.fulfill({
          response,
          headers: { ...response.headers(), 'access-control-allow-origin': url },
        });
      });
      await page.addInitScript(
        ({ id, token, shop }) => {
          if (!localStorage.getItem('udhaar-language')) localStorage.setItem('udhaar-language', 'en');
          localStorage.setItem('khata.shop.' + id, shop);
          localStorage.setItem(
            'sb-placeholder-auth-token',
            JSON.stringify({
              access_token: token,
              refresh_token: 'local-only',
              expires_at: Math.floor(Date.now() / 1000) + 300,
              token_type: 'bearer',
              user: { id, role: 'authenticated', email: id + '@example.invalid' },
            }),
          );
        },
        { id, token, shop },
      );
      await page.goto(url + path);
      return page;
    }
    const button = (p, name) => p.getByRole('button', { name, exact: true });
    const mobile = async (page) =>
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        new URL(page.url()).pathname,
      );
    const page = await open(owner, a, '/customers');
    await button(page, 'Add customer').click();
    await page.locator('[name=name]').fill('Browser test');
    await page.locator('[name=phone]').fill('9876543210');
    await page.locator('[name=limit]').fill('125.00');
    await button(page, 'Save').click();
    await page.getByRole('link', { name: /Browser test/ }).click();
    await page.locator('.big').filter({ hasText: '₹0.00' }).waitFor();
    await mobile(page);
    await button(page, 'Credit given').click();
    await page.locator('[name=amount]').fill('150.505');
    await button(page, 'Save').click();
    await page.getByRole('alert').filter({ hasText: 'two decimal places' }).waitFor();
    await page.locator('[name=amount]').fill('150.50');
    await page.locator('[name=note]').fill('=1+2');
    await button(page, 'Save').click();
    await page.getByText('Credit limit exceeded.').waitFor();
    assert.match(
      await page.getByRole('link', { name: 'WhatsApp reminder' }).getAttribute('href'),
      /^https:\/\/wa.me\/919876543210\?text=/,
    );
    const path = new URL(page.url()).pathname;
    const staffPage = await open(staff, b, path);
    await staffPage.getByText('₹150.50', { exact: true }).first().waitFor();
    assert.equal(await button(staffPage, 'Reverse').count(), 0);
    assert.equal(await button(staffPage, 'Download history').count(), 0);
    await button(staffPage, 'Payment received').click();
    await staffPage.locator('[name=amount]').fill('50');
    await button(staffPage, 'Save').click();
    await staffPage.locator('.big').filter({ hasText: '₹100.50' }).waitFor();
    await mobile(staffPage);
    await page.reload();
    await page.locator('.big').filter({ hasText: '₹100.50' }).waitFor();
    await page
      .locator('.row')
      .filter({ hasText: 'Payment received' })
      .getByRole('button', { name: 'Reverse' })
      .click();
    await page.locator('[name=reason]').fill('Correction');
    await button(page, 'Confirm reversal').click();
    await page.locator('.big').filter({ hasText: '₹150.50' }).waitFor();
    const downloading = page.waitForEvent('download');
    await button(page, 'Download history').click();
    const contents = [];
    for await (const chunk of await (await downloading).createReadStream()) contents.push(chunk);
    assert.ok(Buffer.concat(contents).toString().includes("'=1+2"));
    await page.getByRole('link', { name: 'Dashboard' }).click();
    await page.locator('.metric-primary').filter({ hasText: '₹150.50' }).waitFor();
    await mobile(page);
    await staffPage.reload();
    await button(staffPage, 'Payment received').click();
    await staffPage.locator('[name=amount]').fill('50.50');
    await button(staffPage, 'Save').click();
    await staffPage.locator('.big').filter({ hasText: '₹100.00' }).waitFor();
    await page.bringToFront();
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.locator('.metric-primary').filter({ hasText: '₹100.00' }).waitFor();
    await button(page, 'Hindi').click();
    await page.getByText('Kul baki', { exact: false }).first().waitFor();
    await mobile(page);
    console.log(
      'PASS 375px owner and staff browser workflow, precision, CSV, manual link and dashboard refresh',
    );
  } finally {
    await browser?.close();
    server.closeAllConnections();
    server.close();
    await app.close();
  }
}
