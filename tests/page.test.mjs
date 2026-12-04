// Checks the studio page's own operations, the ones both the form and the assistant call.
// Run: node --test "tests/page.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";

globalThis.document = StubDocument.fromHtml(
  await readFile(new URL("../index.html", import.meta.url), "utf8"),
  "http://localhost:8080/",
);
globalThis.Option = StubOption;

const { App } = await import("../script.js");

const state = App.page.getStudioState();

test("the state reader returns the three packages and the delivery rules", () => {
  assert.equal(state.studio, "Snipe Shot Studio");
  assert.deepEqual(state.services.map((s) => s.id), ["trial", "single", "monthly"]);
  assert.equal(state.services.find((s) => s.id === "monthly").price_usd, 120);
  assert.equal(state.delivery.standard_days, 2);
  assert.ok(state.not_supported.length >= 3);
});

test("a package can be selected, and an unknown one is refused", () => {
  const ok = App.page.selectService({ service: "monthly" });
  assert.equal(ok.ok, true);
  assert.equal(ok.price_usd, 120);
  const bad = App.page.selectService({ service: "free" });
  assert.equal(bad.ok, false);
  assert.match(bad.reason, /packages/i);
});

test("a quote needs a date the studio can hit", () => {
  const good = App.page.estimateQuote({ service: "single", deadline: state.delivery.earliest_delivery });
  assert.equal(good.ok, true);
  assert.equal(good.price_usd, 18);
  const tooSoon = App.page.estimateQuote({ service: "single", deadline: "2020-01-01" });
  assert.equal(tooSoon.ok, false);
  const tooFar = App.page.estimateQuote({ service: "single", deadline: "2030-01-01" });
  assert.equal(tooFar.ok, false);
});

test("a brief with a bad email or a thin goal is refused and changes nothing", () => {
  const before = App.page.getStudioState().brief_drafts;
  const badEmail = App.page.saveBriefDraft({ name: "Sara", email: "sara@", goal: "A video for my bakery in Cairo" });
  assert.equal(badEmail.ok, false);
  const thinGoal = App.page.saveBriefDraft({ name: "Sara", email: "sara@example.com", goal: "video" });
  assert.equal(thinGoal.ok, false);
  assert.equal(App.page.getStudioState().brief_drafts, before);
});

test("a complete brief returns a reference code and the quote", () => {
  const result = App.page.saveBriefDraft({
    name: "Sara",
    email: "sara@example.com",
    goal: "A 30 second video for my bakery in Cairo, showing the morning bread",
    language: "ar-eg",
    service: "single",
    deadline: state.delivery.earliest_delivery,
  });
  assert.equal(result.ok, true);
  assert.match(result.reference, /^SS-\d{3}$/);
  assert.equal(result.price_usd, 18);
  assert.equal(result.delivery_date, state.delivery.earliest_delivery);
  assert.equal(App.page.getStudioState().brief_drafts, 1);
});

test("a brief in another language is refused", () => {
  const result = App.page.saveBriefDraft({
    name: "Sara",
    email: "sara@example.com",
    goal: "A 30 second video for my bakery in Cairo",
    language: "fr",
  });
  assert.equal(result.ok, false);
});
