import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";

import { keypairSigner } from "../../../packages/sdk/src/signing.ts";
import { newSend, signSend } from "../../../packages/sdk/src/sends.ts";
import { readDeployment } from "../src/config.ts";
import { requestRoutes } from "../src/requests.ts";
import { sendRoutes } from "../src/sends.ts";
import { tagRoutes } from "../src/tags.ts";
import { startService } from "./harness.ts";

const PRICE = { supply: 1_002_390_000_000n, funds: 1_003_124_455_781n, ledger: 6302600 };
const T0 = new Date("2026-12-20T10:00:00Z");
const hex = () => randomBytes(32).toString("hex");

let service: Awaited<ReturnType<typeof startService>>;
afterEach(() => service?.close());

type Who = Awaited<ReturnType<typeof service.signIn>>;

async function start() {
  service = await startService({
    routes: (parts) => [...requestRoutes(parts, { current: async () => PRICE }), ...sendRoutes(parts), ...tagRoutes(parts)],
  });
  service.setClock(T0);
  const admit = async () => {
    const who = await service.signIn();
    await service.db.query("INSERT INTO accounts (account, note_key, leaf, status) VALUES ($1, $2, $3, 'admitted')", [who.account, hex(), hex()]);
    return who;
  };
  const tag = (who: Who, value: string) => service.call("POST", `/v1/accounts/${who.account}/tag`, { tag: value }, who.token);
  const send = async (payer: Who, to: string, payee: string, change: Record<string, unknown> = {}) => {
    const signed = await signSend(
      newSend({
        member: "troqpay",
        payer: payer.account,
        payee: { account: payee, tag: to },
        amount: "100",
        reference: "INV-77",
        settlement: readDeployment().settlement,
        now: T0,
        ...change,
      }),
      keypairSigner(payer.keypair),
    );
    return service.call("POST", "/v1/sends", signed, payer.token);
  };
  return { admit, tag, send };
}

describe("paying an Umbu tag", () => {
  it("looks the tag up, takes the payer's send, and only that payer can quote it", async () => {
    const { admit, tag, send } = await start();
    const payer = await admit();
    const payee = await admit();
    const other = await admit();
    expect((await tag(payee, "northwind")).status).toBe(200);
    expect(await service.call("GET", "/v1/tags/northwind", undefined, payer.token)).toEqual({
      status: 200,
      body: { tag: "northwind", account: payee.account },
    });
    const created = await send(payer, "northwind", payee.account);
    expect(created.status).toBe(201);
    expect(created.body.status).toBe("open");
    const id = created.body.id as string;
    expect((await service.call("GET", `/v1/requests/${id}`)).status).toBe(404);
    expect((await service.call("GET", `/v1/sends/${id}`, undefined, other.token)).body.error).toBe("NotAParty");
    expect((await service.call("GET", `/v1/sends/${id}`, undefined, payee.token)).status).toBe(200);
    expect((await service.call("POST", `/v1/requests/${id}/quote`, { member: "troqpay" }, other.token)).body.error).toBe("NotYourSend");
    expect((await service.call("POST", `/v1/requests/${id}/quote`, { member: "troqpay" }, payer.token)).status).toBe(200);
  });

  it("refuses an unknown tag, paying yourself, and a send the payer did not sign", async () => {
    const { admit, tag, send } = await start();
    const payer = await admit();
    const payee = await admit();
    const other = await admit();
    await tag(payee, "northwind");
    await tag(payer, "atlas");
    expect((await service.call("GET", "/v1/tags/nobody_here", undefined, payer.token)).body.error).toBe("UnknownTag");
    expect((await send(payer, "atlas", payer.account)).body.error).toBe("OwnRequest");
    expect((await send(payer, "northwind", other.account)).body.error).toBe("UnknownTag");
    const signed = await signSend(
      newSend({
        member: "troqpay",
        payer: payer.account,
        payee: { account: payee.account, tag: "northwind" },
        amount: "100",
        reference: "INV-77",
        settlement: readDeployment().settlement,
        now: T0,
      }),
      keypairSigner(payee.keypair),
    );
    expect((await service.call("POST", "/v1/sends", signed, payer.token)).body.error).toBe("BadSignature");
  });
});
