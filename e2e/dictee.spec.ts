import { expect, test, type Page } from "@playwright/test";
import { purge, testMarker } from "./helpers";

const EMAIL = process.env.E2E_EMAIL ?? "ippous@gmail.com";
const SECRET = process.env.E2E_SECRET ?? "test-local";

// Déploiement protégé par Vercel : un lien de partage pose le cookie d'accès.
test.beforeEach(async ({ page }) => {
  const share = process.env.E2E_VERCEL_SHARE;
  if (share) await page.goto(`/?_vercel_share=${encodeURIComponent(share)}`);
});

test.afterEach(async ({ page }, info) => {
  await purge(page, testMarker(info));
});

/** Fausse reconnaissance vocale : chaque écoute « entend » la phrase suivante de window.__phrases. */
async function fakeSpeech(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __phrases: string[]; SpeechRecognition: unknown };
    w.__phrases = [];
    w.SpeechRecognition = class {
      lang = "";
      continuous = false;
      interimResults = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        setTimeout(() => {
          const said = w.__phrases.shift() ?? "";
          this.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: said } }] });
          this.onend?.();
        }, 100);
      }
      stop() {}
      abort() {
        this.onend?.();
      }
    };
  });
}

async function say(page: Page, phrase: string) {
  await page.evaluate((p) => (window as unknown as { __phrases: string[] }).__phrases.push(p), phrase);
}

async function login(page: Page) {
  await page.goto("/connexion");
  await page.getByLabel("Adresse e-mail autorisée").fill(EMAIL);
  await page.getByLabel("Code de test").fill(SECRET);
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Arbre des objets" })).toBeVisible();
  await purge(page, testMarker(test.info()));
}

test("dictée dans le nom et la description d'un objet", async ({ page }, info) => {
  const marker = testMarker(info);
  await fakeSpeech(page);
  await login(page);
  await page.goto("/objets/nouveau");
  const mic = page.getByRole("button", { name: "Dicter dans ce champ" });

  // Nom : texte tapé puis complété à la voix, à la suite du curseur
  const nom = page.getByLabel("Nom");
  await nom.fill(`Grange ${marker}`);
  await expect(mic).toBeVisible();
  await say(page, "du bas");
  await mic.click();
  await expect(nom).toHaveValue(`Grange ${marker} du bas`);
  await expect(nom).toBeFocused(); // le focus reste dans le champ

  // Description (éditeur riche) : majuscule en début de texte
  const editor = page.locator(".ProseMirror").first();
  await editor.click();
  await expect(mic).toBeVisible();
  await say(page, "toiture à refaire");
  await mic.click();
  await expect(editor).toContainText("Toiture à refaire");

  await page.getByRole("button", { name: "Créer l'objet" }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Grange ${marker} du bas` })).toBeVisible();
  await expect(page.getByText("Toiture à refaire")).toBeVisible();
});

test("pas de micro dans les champs à forme imposée", async ({ page }) => {
  await fakeSpeech(page);
  await login(page);
  await page.goto("/taches/nouvelle");
  const mic = page.getByRole("button", { name: "Dicter dans ce champ" });
  await page.getByLabel("Titre").focus();
  await expect(mic).toBeVisible();
  await page.locator('input[name="estHours"]').focus();
  await expect(mic).toBeHidden();
});
