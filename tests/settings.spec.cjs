// @ts-check
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('should change the color scheme theme', async ({ page }) => {
  await page.goto('./wfrp-sheet/en/');

  // Open settings modal
  await page.getByRole('button', { name: 'Open settings' }).click();
  const body = await page.locator('body');

  // Switch theme
  // Switch to light color scheme
  await page.getByText('Light', { exact: true }).click();
  await expect(body).toHaveClass('light');

  // Switch to dark color scheme
  await page.getByText('Dark').click();
  await expect(body).toHaveClass('dark');

  // Switch to auto color scheme
  await page.getByText('Auto', { exact: true }).click();
  await expect(body).toHaveClass('');
});

test('imports an original backup and downloads a compatible German export', async ({ page }) => {
  await page.goto('./wfrp-sheet/de/');
  await page.evaluate(() => localStorage.setItem('another-app', 'untouched'));
  await page.getByRole('button', { name: 'Einstellungen öffnen' }).click();
  await page.locator('#import-db').setInputFiles('tests/assets/right-data.json');
  await page.getByRole('button', { name: 'JSON importieren' }).click();
  await expect(page.getByText('Charakterdaten importiert.')).toBeVisible();
  await page.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.locator('#name')).toHaveValue('Helga Hammerstein');
  await expect(page.locator('#current-ws')).toHaveText('41');
  await page.locator('#name').fill('Jägerin Änne');
  await page.reload();
  await expect(page.locator('#name')).toHaveValue('Jägerin Änne');

  await page.getByRole('button', { name: 'Einstellungen öffnen' }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'JSON herunterladen' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.json$/);
  const backupPath = await download.path();
  const backup = JSON.parse(await readFile(backupPath, 'utf8'));
  expect(backup).toMatchObject({ name: 'Jägerin Änne', species: 'human', 'ws-i': '39', 'ws-a': '2' });
  expect(backup).not.toHaveProperty('another-app');

  await page.getByRole('button', { name: 'Löschen', exact: true }).click();
  await page.locator('#import-db').setInputFiles({
    name: 'sicherung.json',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await page.getByRole('button', { name: 'JSON importieren' }).click();
  await page.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.locator('#name')).toHaveValue('Jägerin Änne');
});

test('should not import data if input file is empty', async ({ page }) => {
  await page.goto('./wfrp-sheet/en/');

  // Open settings modal
  await page.getByRole('button', { name: 'Open settings' }).click();

  // Click on Send Button
  await page.locator('#import-button').click()

  // Error
  await expect(page.locator('#import-db-error-empty')).toBeVisible();
});

test('should not import data if inputted file is not a json file', async ({ page }) => {
  await page.goto('./wfrp-sheet/en/');

  // Open settings modal
  await page.getByRole('button', { name: 'Open settings' }).click();

  // Choose a non-json file
  await page.locator('#import-db').setInputFiles('tests/assets/not-a-json.svg');

  // Click on Send Button
  await page.locator('#import-button').click()

  // Error
  await expect(page.locator('#import-db-error-file')).toBeVisible();
});

test('should not import data if inputted file is not a parsable json file', async ({ page }) => {
  await page.goto('./wfrp-sheet/en/');

  // Open settings modal
  await page.getByRole('button', { name: 'Open settings' }).click();

  // Choose a non-json file
  await page.locator('#import-db').setInputFiles('tests/assets/wrong-data.json');

  // Click on Send Button
  await page.locator('#import-button').click()

  // Error
  await expect(page.locator('#import-db-error')).toBeVisible();
});

test('should import data if inputted file is a parsable json file', async ({ page }) => {
  await page.goto('./wfrp-sheet/en/');

  // Open settings modal
  await page.getByRole('button', { name: 'Open settings' }).click();

  // Choose a json file
  await page.locator('#import-db').setInputFiles('tests/assets/right-data.json');

  // Click on Send Button
  await page.locator('#import-button').click()

  // Success
  await expect(page.locator('#import-db-success')).toBeVisible();
});

test('should link to changelog', async ({ page }) => {
  await page.goto('./wfrp-sheet/en/');

  // Open settings modal
  await page.getByRole('button', { name: 'Open settings' }).click();

  const source = await page.getByRole('link', { name: 'Source code on GitHub' }).getAttribute('href');
  await expect(page.getByRole('link', { name: 'Read the CHANGELOG.md' }))
    .toHaveAttribute('href', `${source}/blob/main/CHANGELOG.md`);
});

test('clears only character data while keeping the theme and other site data', async ({ page }) => {
  await page.goto("./wfrp-sheet/en/");
  await page.locator('#name').fill('Helga');
  await page.evaluate(() => localStorage.setItem('another-app', 'untouched'));
  await page.getByRole("button", { name: "Open settings" }).click();
  await page.getByText('Dark', { exact: true }).click();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await page.reload();
  await expect(page.locator('#name')).toHaveValue('');
  await expect(page.locator('body')).toHaveClass('dark');
  expect(await page.evaluate(() => localStorage.getItem('another-app'))).toBe('untouched');
});
