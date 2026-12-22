import { test, expect, type Browser, type Page } from "@playwright/test";

/** Cria a sala num contexto novo e devolve a página e o código. */
async function createRoom(browser: Browser, name: string, mode = "preset") {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/create");
  await page.getByPlaceholder("Digite seu nome").fill(name);
  if (mode === "custom") {
    await page.locator("select").first().selectOption("custom");
  }
  await page.getByRole("button", { name: "Criar Sala" }).click();
  await page.waitForURL(/\/lobby\/[A-Z0-9]{6}$/);
  const code = page.url().split("/").pop()!;
  return { page, context, code };
}

/** Entra na sala num contexto novo. */
async function joinRoom(browser: Browser, code: string, name: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`/join?code=${code}`);
  await page.getByPlaceholder("Digite seu nome").fill(name);
  await page.getByRole("button", { name: "Entrar na Sala" }).click();
  await page.waitForURL(new RegExp(`/lobby/${code}$`));
  return { page, context };
}

/** Simula o app ir para segundo plano e voltar (evento de visibilidade). */
async function setVisibility(page: Page, state: "visible" | "hidden") {
  await page.evaluate((s) => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => s,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);
}

async function startPresetGame(browser: Browser) {
  const owner = await createRoom(browser, "Ana");
  const guest = await joinRoom(browser, owner.code, "Bia");
  await expect(owner.page.getByText("Bia", { exact: true })).toBeVisible();
  await owner.page.getByRole("button", { name: "Iniciar Jogo" }).click();
  await owner.page.waitForURL(/\/game\//);
  await guest.page.waitForURL(/\/game\//);
  await expect(guest.page.getByText("Outros Jogadores")).toBeVisible();
  return { owner, guest };
}

test("cada um vê o personagem do outro, nunca o próprio", async ({ browser }) => {
  const { owner, guest } = await startPresetGame(browser);

  await expect(owner.page.getByText("Bia", { exact: true })).toBeVisible();
  await expect(owner.page.getByText("Ana", { exact: true })).toHaveCount(0);
  await expect(guest.page.getByText("Ana", { exact: true })).toBeVisible();
});

test("sem rede por um tempo e volta: continua na mesma partida", async ({ browser }) => {
  const { owner, guest } = await startPresetGame(browser);
  const itemBefore = await owner.page.locator(".rounded-full.font-semibold").first().textContent();

  await guest.context.setOffline(true);
  await setVisibility(guest.page, "hidden");
  await guest.page.waitForTimeout(4000);
  await guest.context.setOffline(false);
  await setVisibility(guest.page, "visible");

  await expect(guest.page.getByText("Outros Jogadores")).toBeVisible();
  await expect(guest.page.getByText("Reconectando…")).toBeHidden({ timeout: 15_000 });
  await expect(guest.page).toHaveURL(/\/game\//);
  const itemAfter = await owner.page.locator(".rounded-full.font-semibold").first().textContent();
  expect(itemAfter).toBe(itemBefore);
});

test("recarregar a página no meio da partida volta ao jogo", async ({ browser }) => {
  const { guest } = await startPresetGame(browser);
  await guest.page.reload();
  await expect(guest.page.getByText("Outros Jogadores")).toBeVisible();
  await expect(guest.page.getByText("Ana", { exact: true })).toBeVisible();
});

test("fechar a aba e reabrir o site pela Home volta ao jogo", async ({ browser }) => {
  const { guest } = await startPresetGame(browser);
  const reopened = await guest.context.newPage();
  await guest.page.close();
  await reopened.goto("/");
  await reopened.waitForURL(/\/game\//);
  await expect(reopened.getByText("Outros Jogadores")).toBeVisible();
});

test("abrir em outra aba avisa a antiga, que pode retomar", async ({ browser }) => {
  const { guest } = await startPresetGame(browser);
  const second = await guest.context.newPage();
  await second.goto("/");
  await second.waitForURL(/\/game\//);

  await expect(guest.page.getByText("A sala foi aberta em outra aba ou aparelho.")).toBeVisible();
  await guest.page.getByRole("button", { name: "Jogar por aqui" }).click();
  await expect(second.getByText("A sala foi aberta em outra aba ou aparelho.")).toBeVisible();
});

test("dono remove jogador: o removido volta à Home com aviso", async ({ browser }) => {
  const owner = await createRoom(browser, "Ana");
  const guest = await joinRoom(browser, owner.code, "Bia");
  await owner.page.getByLabel("Remover Bia").click();
  await owner.page.getByRole("button", { name: "Remover", exact: true }).click();
  await guest.page.waitForURL(/\/$/);
  await expect(guest.page.getByText("Você foi removido da sala pelo dono.")).toBeVisible();
});

test("modo custom: atribuição sobrevive a ir para outro app e voltar", async ({ browser }) => {
  const owner = await createRoom(browser, "Ana", "custom");
  const guest = await joinRoom(browser, owner.code, "Bia");
  await expect(owner.page.getByText("Bia", { exact: true })).toBeVisible();
  await owner.page.getByRole("button", { name: "Iniciar Jogo" }).click();
  await guest.page.waitForURL(/\/game\//);

  await guest.context.setOffline(true);
  await guest.page.waitForTimeout(3000);
  await guest.context.setOffline(false);
  await setVisibility(guest.page, "visible");

  await guest.page.getByPlaceholder("Ex: Einstein, Pikachu, Batman...").fill("Pelé");
  await guest.page.getByRole("button", { name: "Confirmar Atribuição" }).click();
  await owner.page.getByPlaceholder("Ex: Einstein, Pikachu, Batman...").fill("Xuxa");
  await owner.page.getByRole("button", { name: "Confirmar Atribuição" }).click();

  await expect(guest.page.getByText("Pelé")).toBeVisible();
  await expect(owner.page.getByText("Xuxa")).toBeVisible();
  await expect(owner.page.getByText("Pelé")).toHaveCount(0);
  await expect(guest.page.getByText("Xuxa")).toHaveCount(0);
});
