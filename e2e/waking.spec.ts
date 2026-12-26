import { test, expect } from "@playwright/test";

const NOTICE = /O servidor estava em repouso/;

test("servidor dormindo: avisa na primeira conexão e se recupera sozinho", async ({ page }) => {
  let awake = false;
  await page.routeWebSocket(/socket\.io/, (ws) => {
    if (awake) ws.connectToServer();
  });

  await page.goto("/create");

  await expect(page.getByText(NOTICE)).toBeVisible();
  if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/w-whoami.png` });
  awake = true;
  await expect(page.getByText(NOTICE)).toBeHidden({ timeout: 20_000 });
  await page.getByPlaceholder("Digite seu nome").fill("Ana");
  await page.getByRole("button", { name: "Criar Sala" }).click();
  await page.waitForURL(/\/lobby\/[A-Z0-9]{6}$/);
});
