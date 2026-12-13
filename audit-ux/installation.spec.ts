import { expect, test } from '@playwright/test';

/**
 * Contrôle de l'installation : ouvre une page, vérifie son contenu et en fait
 * une capture. Page autonome (aucun réseau, aucun serveur de développement).
 */
const PAGE = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Contrôle Playwright</title>
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="font-family:system-ui;margin:2rem">
  <h1>Playwright est opérationnel</h1>
  <p id="largeur"></p>
  <script>document.getElementById('largeur').textContent = 'Largeur de la fenêtre : ' + window.innerWidth + ' px';</script>
</body></html>`;

test('Playwright ouvre une page et produit une capture', async ({ page }, testInfo) => {
  await page.goto('data:text/html;charset=utf-8,' + encodeURIComponent(PAGE));
  await expect(page).toHaveTitle('Contrôle Playwright');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  // La largeur affichée doit correspondre au profil d'écran testé.
  const attendu = testInfo.project.use.viewport?.width;
  await expect(page.locator('#largeur')).toContainText(`${attendu} px`);

  await page.screenshot({
    path: `audit-ux/sorties/captures/installation-${testInfo.project.name}.png`,
    fullPage: true,
  });
});
