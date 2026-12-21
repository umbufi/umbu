// The A→B→C run in headless Chrome, each business in a browser of its own:
//   1. A opens its TroqPay account and adds its test USDC to Umbu, as the
//      home's first task offers: the money waits private before any payment.
//   2. B, on the reference client, shares an expiring request for 250 USDC.
//   3. A opens the link in TroqPay and pays from its private balance.
//   4. A and B share receipts for the same payment. A browser with no account
//      checks both links, and a copy with one field changed fails.
//   5. C, on TroqPay, asks for 100 USDC using B's tag; B pays from what it
//      received. C shares its proof of payment the same way.
//   6. B pays C's tag directly, then A pays B's tag directly.
// The auditor must be running: each payment counts once it is confirmed. The
// receipts and what the verifier saw go to evidence/receipts-<first request>.json.
//
//   node scripts/testnet/abc.ts [service url]   (default http://127.0.0.1:8092)
//   node scripts/testnet/abc.ts --hosted        (the apps and service on Railway)
//   UX_CAPTURE_DIR=/tmp/umbu-review node scripts/testnet/abc.ts --hosted
//
// Locally, start the service with MEMBER_APP_URLS='{"troqpay":"http://127.0.0.1:5181/","reference-client":"http://127.0.0.1:5180/"}'.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright-core";
import { createServer } from "vite";

const HOSTED = {
  service: "https://network-testnet.up.railway.app",
  reference: "https://reference-client-testnet.up.railway.app/",
  troqpay: "https://troqpay-app-testnet.up.railway.app/",
};
const hosted = process.argv.includes("--hosted");
const service = hosted ? HOSTED.service : (process.argv[2] ?? "http://127.0.0.1:8092");
process.env.VITE_NETWORK_URL = service;
const config = (app: string) => new URL(`../../apps/${app}/vite.config.ts`, import.meta.url).pathname;
const servers = hosted ? [] : [await createServer({ configFile: config("reference-client"), logLevel: "warn" }), await createServer({ configFile: config("troqpay"), logLevel: "warn" })];
for (const server of servers) await server.listen();
const REFERENCE = hosted ? HOSTED.reference : "http://127.0.0.1:5180/";
const TROQPAY = hosted ? HOSTED.troqpay : "http://127.0.0.1:5181/";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const captureDir = process.env.UX_CAPTURE_DIR;
if (captureDir) mkdirSync(captureDir, { recursive: true });
async function capture(page: Page, name: string) {
  if (captureDir) await page.screenshot({ path: join(captureDir, `${name}.png`), fullPage: true });
}
const started = Date.now();
const log = (who: string, text: string) => console.log(`${String(Math.round((Date.now() - started) / 1000)).padStart(4)} s  ${who}: ${text}`);

async function open(who: string, address: string) {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  page.on("pageerror", (error) => console.error(`${who} page error: ${error.message.slice(0, 300)}`));
  page.on("console", (message) => {
    if (message.type() === "error") console.error(`${who} page: ${message.text().slice(0, 300)}`);
  });
  await page.goto(address);
  return page;
}

/** Logs each stage the page shows until `selector` or an error appears. */
async function until(who: string, page: Page, selector: string) {
  let last = "";
  const stages = setInterval(async () => {
    const text = await page.getByTestId("stage").textContent({ timeout: 1000 }).catch(() => null);
    if (text && text !== last) log(who, (last = text));
  }, 500);
  try {
    await page.locator(`${selector}, [data-testid=error]`).first().waitFor({ timeout: 600_000 });
  } finally {
    clearInterval(stages);
  }
  const failed = await page.getByTestId("error").textContent({ timeout: 100 }).catch(() => null);
  if (failed) throw new Error(`${who}: the page says: ${failed}`);
}

async function signUp(who: string, page: Page, name: string, country: string, done: string) {
  await page.getByTestId("name").fill(name);
  await page.getByTestId("country").selectOption(country);
  await page.getByTestId("create").click();
  await until(who, page, done);
  log(who, "account open");
}

async function ask(who: string, page: Page, amount: string, reference: string, to?: string) {
  await page.getByTestId("charge").click();
  if (to) await page.getByTestId("to").fill(to);
  await page.getByTestId("amount").fill(amount);
  await page.getByTestId("reference").fill(reference);
  await page.getByTestId("days").selectOption("1");
  await page.getByTestId("send-request").click();
  const link = await page.getByTestId("link").inputValue({ timeout: 60_000 });
  assert.equal(await page.getByTestId("charge-result").textContent(), to ? "Charge sent" : "Link ready");
  log(who, `asks ${amount} USDC (${reference}): ${link}`);
  return { link, id: link.split("/r/")[1] };
}

async function chooseTag(page: Page, tag: string) {
  const choose = page.getByTestId("choose-tag");
  await page.getByTestId("tag-input").or(choose).waitFor({ timeout: 120_000 });
  if (await choose.isVisible()) await choose.click();
  await page.getByTestId("tag-input").fill(tag);
  await page.getByTestId("tag-save").click();
  await page.getByTestId("my-tag").waitFor({ timeout: 60_000 });
  assert.equal(await page.getByTestId("my-tag").textContent(), tag);
}

/** Adds everything outside the private balance to Umbu from the home's task, all of it as prefilled. */
async function addAll(who: string, page: Page) {
  await page.locator("[data-testid=balance]:not([aria-busy])").waitFor({ timeout: 300_000 });
  await page.getByTestId("add-start").click();
  await page.waitForFunction(() => ((document.querySelector("[data-testid=add-amount]") as HTMLInputElement | null)?.value ?? "") !== "", null, { timeout: 120_000 });
  log(who, `adds ${await page.getByTestId("add-amount").inputValue()} USDC to Umbu`);
  await page.getByTestId("add-confirm").click();
  await until(who, page, "[data-testid=added]");
  await page.getByTestId("done").click();
  await page.locator("[data-testid=balance]:not([aria-busy])").waitFor({ timeout: 300_000 });
  log(who, `balance ${await page.getByTestId("balance").textContent()}, ${await page.getByTestId("private").textContent()}`);
}

const explorer = (hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`;

/** Confirms each payment is funded from Umbu and carries a usable transaction link. */
async function payFromUmbu(who: string, page: Page) {
  const button = page.getByTestId("pay");
  await button.waitFor({ timeout: 120_000 });
  const fee = page.getByTestId("pay-fee");
  await fee.waitFor({ timeout: 120_000 });
  await page.waitForFunction(() => document.querySelector("[data-testid=pay-fee]")?.textContent !== "…", null, { timeout: 120_000 });
  assert.match((await fee.textContent()) ?? "", /^\d+\.\d{2} USDC$/);
  assert.equal(await page.getByTestId("pay-topup").isVisible(), false, `${who} must reuse the balance in Umbu`);
  assert.equal(await button.textContent(), "Pay with Umbu");
  log(who, `fee ${await fee.textContent()}, no top-up`);
  await capture(page, `review-${who.replaceAll(/[^a-z0-9]+/gi, "-").toLowerCase()}`);
  await button.click();
  await until(who, page, "[data-testid=paid]");
  await page.getByText("Details", { exact: true }).click();
  const link = page.getByTestId("paid-tx");
  const hash = (await link.textContent())?.trim() ?? "";
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.equal(await link.getAttribute("href"), explorer(hash));
  log(who, `transaction ${hash}`);
  return hash;
}

async function confirmed(id: string) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const { status } = await (await fetch(new URL(`/v1/requests/${id}`, service))).json();
    if (status === "paid") return;
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error(`request ${id} was not confirmed in 5 minutes; is the auditor running?`);
}

/** The payee shares its receipt from the list of requests; returns the link. */
async function shareReceipt(who: string, page: Page, home: string, reference: string) {
  // One navigation only: two in a row race the wallet's local database.
  await page.goto(home);
  const row = page.locator("li").filter({ hasText: reference });
  await row.getByTestId("receipt").click({ timeout: 120_000 });
  const link = await row.getByTestId("receipt-link").inputValue({ timeout: 300_000 });
  log(who, `receipt link of ${link.length} characters`);
  return link;
}

/** Opens a sent payment's receipt and returns its shareable link. */
async function sharePayerReceipt(page: Page, id: string, hash: string) {
  await page.locator(`[data-payment-receipt="${id}"]`).click({ timeout: 120_000 });
  const receipt = page.locator("li").filter({ has: page.locator(`[data-testid=payment-receipt-tx][href="${explorer(hash)}"]`) });
  await receipt.getByTestId("share-payment-receipt").click();
  return receipt.getByTestId("receipt-link").inputValue();
}

const bundleOf = (link: string) => JSON.parse(Buffer.from(link.split("#/verify/")[1], "base64url").toString("utf8"));
const linkWith = (link: string, bundle: unknown) => `${link.split("#/verify/")[0]}#/verify/${Buffer.from(JSON.stringify(bundle)).toString("base64url")}`;

/** Opens a receipt link in a browser with no account and reads what it says. */
async function verify(who: string, link: string) {
  const page = await open(who, link);
  await page.getByTestId("verify-result").waitFor({ timeout: 300_000 });
  const read = async (id: string) => (await page.getByTestId(id).textContent({ timeout: 1000 }).catch(() => null))?.trim() ?? null;
  const tx = page.getByTestId("verify-tx");
  const seen = {
    result: await read("verify-result"),
    network: await read("verify-network"),
    selective: await read("verify-selective"),
    amount: await read("verify-amount"),
    payee: await read("verify-payee"),
    transaction: await read("verify-tx"),
    explorer: await tx.count() ? await tx.getAttribute("href") : null,
  };
  await capture(page, `verify-${who}-${seen.result === "Valid" || seen.result === "Payment confirmed" ? seen.transaction : "invalid"}`);
  log(who, JSON.stringify(seen));
  await page.context().close();
  return seen;
}

function checkReceipt(seen: Awaited<ReturnType<typeof verify>>, hash: string, amount: number, payee: string, verdict: string, withReceiverProof = true) {
  assert.equal(seen.result, verdict);
  assert.equal(seen.network, verdict === "Valid" ? "Valid" : "Yes");
  assert.equal(seen.selective, withReceiverProof ? seen.network : "Not included");
  assert.equal(Number(seen.amount?.replace(/ USDC$/, "").replaceAll(",", "")), amount);
  assert.equal(seen.payee, payee);
  assert.equal(seen.transaction, hash);
  assert.equal(seen.explorer, explorer(hash));
}

async function balance(who: string, page: Page) {
  await page.goto(page.url().split("#")[0]);
  await page.locator("[data-testid=balance]:not([aria-busy])").waitFor({ timeout: 300_000 });
  log(who, `balance ${await page.getByTestId("balance").textContent()}`);
}

try {
  const a = await open("A", TROQPAY);
  await signUp("A", a, "Atlas Trading", "BR", "[data-testid=balance]");
  await addAll("A", a);
  await capture(a, "01-troqpay-balance");

  const b = await open("B", REFERENCE);
  await b.setViewportSize({ width: 1280, height: 800 });
  await signUp("B", b, "Northwind Supply Ltd", "DE", "[data-testid=balance]");
  await b.locator("[data-testid=balance]:not([aria-busy])").waitFor({ timeout: 300_000 });
  await capture(b, "02-neobank-account");
  const first = await ask("B", b, "250", "INV-2031");

  const response = await fetch(first.link);
  assert.ok(response.ok);
  assert.match(await response.text(), /250\.00 USDC[\s\S]*Northwind Supply Ltd[\s\S]*Valid until/);
  const signedResponse = await fetch(new URL(`/v1/requests/${first.id}`, service));
  assert.ok(signedResponse.ok);
  const { request: { request: { createdAt, expiresAt } } } = await signedResponse.json();
  assert.equal(Date.parse(expiresAt) - Date.parse(createdAt), 86_400_000);
  await a.getByTestId("pay-action").click();
  await a.getByTestId("pay-link").fill(first.link);
  await a.getByTestId("open-link").click();
  await a.getByTestId("pay").waitFor({ timeout: 120_000 });
  await capture(a, "03-troqpay-review");
  const txA = await payFromUmbu("A", a);
  await confirmed(first.id);
  log("auditor", `request ${first.id.slice(0, 12)} paid`);
  // The payer shares the network receipt from its own activity.
  await a.getByTestId("done").click();
  const aLink = await sharePayerReceipt(a, first.id, txA);
  const aBundle = bundleOf(aLink);
  const aChecked = await verify("A-payer", aLink);
  checkReceipt(aChecked, txA, 250, "Northwind Supply Ltd", "Payment confirmed", false);
  await a.locator("[data-testid=balance]:not([aria-busy])").waitFor({ timeout: 300_000 });
  await capture(a, "04-troqpay-payment-receipt");

  // B proves what it received; a stranger checks it, then two changed copies.
  const bLink = await shareReceipt("B", b, REFERENCE, "INV-2031");
  await capture(b, "05-neobank-receipt");
  const bBundle = bundleOf(bLink);
  assert.deepEqual(aBundle, { network: bBundle.network });
  const honest = await verify("verifier", bLink);
  checkReceipt(honest, txA, 250, "Northwind Supply Ltd", "Valid");
  const changedAmount = await verify("verifier", linkWith(bLink, { ...bBundle, network: { ...bBundle.network, receipt: { ...bBundle.network.receipt, amount: "2500.0000000" } } }));
  const changedNote = await verify(
    "verifier",
    linkWith(bLink, { ...bBundle, selective: { ...bBundle.selective, publicInputs: { ...bBundle.selective.publicInputs, amounts: bBundle.selective.publicInputs.amounts.map((amount: string) => String(BigInt(amount) * 10n)) } } }),
  );
  assert.equal(changedAmount.result, "Not valid");
  assert.equal(changedNote.result, "Not valid");

  const c = await open("C", TROQPAY);
  await signUp("C", c, "Lumen Studio", "MX", "[data-testid=balance]");
  const suffix = randomBytes(5).toString("hex");
  const bTag = `@northwind_${suffix}`;
  const cTag = `@lumen_${suffix}`;
  await chooseTag(b, bTag);
  const second = await ask("C", c, "100", "INV-77", bTag);
  await c.getByTestId("done").click();
  await chooseTag(c, cTag);

  // B pays C from what A paid it, right from the inbox.
  const review = b.locator(`[data-testid=review][href="#/pay/${second.id}"]`);
  await review.click({ timeout: 120_000 });
  const txB = await payFromUmbu("B", b);
  await confirmed(second.id);
  log("auditor", `request ${second.id.slice(0, 12)} paid`);

  const cLink = await shareReceipt("C", c, TROQPAY, "INV-77");
  const cBundle = bundleOf(cLink);
  const cChecked = await verify("verifier", cLink);
  checkReceipt(cChecked, txB, 100, "Lumen Studio", "Payment confirmed");

  await b.getByTestId("done").click();
  const bPayerLink = await sharePayerReceipt(b, second.id, txB);
  const bPayerChecked = await verify("B-payer", bPayerLink);
  checkReceipt(bPayerChecked, txB, 100, "Lumen Studio", "Valid", false);
  assert.deepEqual(bundleOf(bPayerLink), { network: cBundle.network });
  await b.getByTestId("pay-action").click();
  await b.getByTestId("pay-to").fill(cTag);
  await b.getByTestId("pay-tag-amount").fill("25");
  await b.getByTestId("pay-tag-reference").fill("TAG-25");
  await b.getByTestId("pay-tag-continue").click();
  const txDirect = await payFromUmbu("B (direct send)", b);
  assert.equal(await b.getByTestId("paid").textContent(), "Paid");
  await b.getByTestId("done").click();
  await b.getByTestId("payment-receipt").first().click({ timeout: 120_000 });
  assert.equal(await b.getByTestId("payment-receipt-tx").getAttribute("href"), explorer(txDirect));
  await capture(b, "06-neobank-payment-receipt");
  const directLink = await shareReceipt("C", c, TROQPAY, "TAG-25");
  const directBundle = bundleOf(directLink);
  const directChecked = await verify("verifier", directLink);
  checkReceipt(directChecked, txDirect, 25, cTag, "Payment confirmed");

  // Repeat the direct send in the other direction, to the reference client.
  await a.getByTestId("pay-action").click();
  await a.getByTestId("pay-to").fill(bTag);
  await a.getByTestId("pay-tag-amount").fill("10");
  await a.getByTestId("pay-tag-reference").fill("TAG-10");
  await a.getByTestId("pay-tag-continue").click();
  const txToB = await payFromUmbu("A (direct send)", a);
  assert.equal(await a.getByTestId("paid").textContent(), "Paid");
  await a.getByTestId("done").click();
  const sentToB = a.locator("li").filter({ hasText: "TAG-10" });
  await sentToB.getByTestId("payment-receipt").click({ timeout: 120_000 });
  assert.equal(await sentToB.getByTestId("payment-receipt-tx").getAttribute("href"), explorer(txToB));
  const directToBLink = await shareReceipt("B", b, REFERENCE, "TAG-10");
  await capture(b, "07-neobank-direct-receipt");
  const directToBBundle = bundleOf(directToBLink);
  const directToBChecked = await verify("verifier", directToBLink);
  checkReceipt(directToBChecked, txToB, 10, bTag, "Valid");
  const file = new URL(`../../evidence/receipts-${first.id.slice(0, 12)}.json`, import.meta.url);
  writeFileSync(
    file,
    `${JSON.stringify(
      {
        service,
        recordedAt: new Date().toISOString(),
        runs: [
          { payee: "B (reference client)", receipts: bBundle, verifier: { honest, changedAmount, changedNote } },
          { payee: "C (TroqPay)", receipts: cBundle, verifier: { honest: cChecked } },
          { payee: "C (direct to tag)", receipts: directBundle, verifier: { honest: directChecked } },
          { payee: "B (direct to tag)", receipts: directToBBundle, verifier: { honest: directToBChecked } },
        ],
      },
      null,
      2,
    )}\n`,
  );
  log("evidence", file.pathname);

  await balance("A", a);
  await balance("B", b);
  await balance("C", c);
} finally {
  await browser.close();
  for (const server of servers) await server.close();
}
