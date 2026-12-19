import { Keypair } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";

import { keypairSigner } from "../src/signing.ts";
import { checkSend, newSend, SendError, sendId, signSend, signedSendText, verifySend } from "../src/sends.ts";
import { TESTNET } from "../src/client/deployment.ts";

const payer = Keypair.random();
const payee = Keypair.random();
const settlement = TESTNET.settlement;

const fresh = (change: Partial<Parameters<typeof newSend>[0]> = {}) =>
  newSend({
    member: "troqpay",
    payer: payer.publicKey(),
    payee: { account: payee.publicKey(), tag: "northwind" },
    amount: "100",
    reference: "INV-77",
    settlement,
    now: new Date("2026-12-20T10:00:00Z"),
    nonce: "abcdefghijklmnop",
    ...change,
  });

describe("payment sends", () => {
  it("signs a text no payment request can be, and the payer's signature checks", async () => {
    const send = fresh();
    expect(signedSendText(send).startsWith("umbu/1:payment-send\n")).toBe(true);
    const signed = await signSend(send, keypairSigner(payer));
    expect(verifySend(signed, settlement, new Date("2026-12-20T10:01:00Z"))).toEqual({ id: sendId(send), send });
  });

  it("refuses a send signed by another account, another tag shape and an expired one", async () => {
    const send = fresh();
    const other = await signSend(send, keypairSigner(payee));
    expect(() => verifySend(other, settlement, new Date("2026-12-20T10:01:00Z"))).toThrow(SendError);
    expect(() => checkSend({ ...send, payee: { account: payee.publicKey(), tag: "@northwind" } })).toThrow(SendError);
    const signed = await signSend(send, keypairSigner(payer));
    expect(() => verifySend(signed, settlement, new Date("2026-12-20T12:00:00Z"))).toThrow(/expired/);
  });
});
