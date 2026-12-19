// Payer-initiated sends (Integration Profile umbu/1). The payer signs a
// payment to an Umbu tag: no request from the payee is needed. The signed
// text is PREFIX followed by the send in canonical JSON, and the send's id
// is the SHA-256 of that text.

import { StrKey } from "@stellar/stellar-sdk";
import { Buffer } from "buffer";

import { canonicalize } from "./requests/canonical.ts";
import { CLOCK_SKEW_SECONDS, MAX_VALIDITY_SECONDS, PROFILE, type Settlement } from "./requests/request.ts";
import { fromBase64Url, type MessageSigner, sha256, toBase64Url, verifyMessage } from "./signing.ts";
import { parseTag } from "./tags.ts";

export const SEND_TYPE = "payment-send";
export const SEND_PREFIX = "umbu/1:payment-send\n";
/** How long a send stays payable if the payer does not finish it. */
export const SEND_VALIDITY_SECONDS = 60 * 60;

export interface PaymentSend {
  profile: typeof PROFILE;
  type: typeof SEND_TYPE;
  network: string;
  member: string;
  /** The account that pays. */
  payer: string;
  payee: { account: string; tag: string };
  amount: string;
  currency: string;
  settlement: { pool: string; asset: string };
  reference: string;
  createdAt: string;
  expiresAt: string;
  nonce: string;
}

export interface SignedSend {
  send: PaymentSend;
  signature: string;
}

export type SendErrorCode = "Malformed" | "BadSignature" | "WrongNetwork" | "WrongCurrency" | "WrongPool" | "WrongAsset" | "TooLong" | "NotYetValid" | "Expired";

export class SendError extends Error {
  readonly code: SendErrorCode;
  constructor(code: SendErrorCode, message: string) {
    super(message);
    this.name = "SendError";
    this.code = code;
  }
}

const AMOUNT = /^(0|[1-9][0-9]{0,10})\.[0-9]{7}$/;
const DATE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$/;
const NETWORK = /^stellar:[a-z]+$/;
const MEMBER = /^[a-z0-9][a-z0-9-]{0,62}$/;
const CURRENCY = /^([A-Za-z0-9]{1,12}):(G[A-Z2-7]{55})$/;
const NONCE = /^[A-Za-z0-9_-]{16,64}$/;
const TEXT = /^[^\p{Cc}\p{Cf}]+$/u;
const KEYS = {
  send: ["amount", "createdAt", "currency", "expiresAt", "member", "network", "nonce", "payee", "payer", "profile", "reference", "settlement", "type"],
  payee: ["account", "tag"],
  settlement: ["asset", "pool"],
  signed: ["send", "signature"],
} as const;

const malformed = (message: string): never => {
  throw new SendError("Malformed", message);
};

function object(value: unknown, keys: readonly string[], where: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return malformed(`${where} must be an object`);
  const found = Object.keys(value).sort().join(",");
  if (found !== [...keys].sort().join(",")) return malformed(`${where} must have exactly ${keys.join(", ")}`);
  return value as Record<string, unknown>;
}

function text(value: unknown, where: string, pattern: RegExp, max = 256): string {
  if (typeof value !== "string") return malformed(`${where} must be text`);
  if (value.length > max || !pattern.test(value)) return malformed(`${where} is not valid`);
  return value;
}

const seconds = (date: string) => Date.parse(date) / 1000;

function date(value: unknown, where: string): string {
  const found = text(value, where, DATE);
  const parsed = new Date(found);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().replace(".000Z", "Z") !== found) malformed(`${where} is not a date`);
  return found;
}

export function checkSend(value: unknown): PaymentSend {
  const send = object(value, KEYS.send, "send");
  text(send.profile, "profile", /^umbu\/1$/);
  text(send.type, "type", /^payment-send$/);
  text(send.network, "network", NETWORK, 64);
  text(send.member, "member", MEMBER, 63);
  if (!StrKey.isValidEd25519PublicKey(text(send.payer, "payer", /^G/))) malformed("payer is not a Stellar account");
  const payee = object(send.payee, KEYS.payee, "payee");
  if (!StrKey.isValidEd25519PublicKey(text(payee.account, "payee.account", /^G/))) malformed("payee.account is not a Stellar account");
  if (!parseTag(payee.tag) || payee.tag !== parseTag(payee.tag)) malformed("payee.tag is not a tag");
  const amount = text(send.amount, "amount", AMOUNT);
  if (/^0\.0+$/.test(amount)) malformed("amount must be more than zero");
  const currency = CURRENCY.exec(text(send.currency, "currency", CURRENCY));
  if (!currency || !StrKey.isValidEd25519PublicKey(currency[2])) malformed("currency issuer is not a Stellar account");
  const settlement = object(send.settlement, KEYS.settlement, "settlement");
  if (!StrKey.isValidContract(text(settlement.pool, "settlement.pool", /^C/))) malformed("settlement.pool is not a contract");
  if (!StrKey.isValidContract(text(settlement.asset, "settlement.asset", /^C/))) malformed("settlement.asset is not a contract");
  text(send.reference, "reference", TEXT, 64);
  const created = date(send.createdAt, "createdAt");
  const expires = date(send.expiresAt, "expiresAt");
  if (seconds(expires) <= seconds(created)) malformed("expiresAt must be after createdAt");
  text(send.nonce, "nonce", NONCE, 64);
  return send as unknown as PaymentSend;
}

export const signedSendText = (send: PaymentSend) => SEND_PREFIX + canonicalize(checkSend(send));
export const sendId = (send: PaymentSend) => sha256(signedSendText(send)).toString("hex");

const decimals = (amount: string) => {
  const match = /^([0-9]+)(?:\.([0-9]{1,7}))?$/.exec(amount.trim());
  if (!match) return malformed("amount must be a positive number with at most 7 decimals");
  return `${match[1].replace(/^0+(?=[0-9])/, "")}.${(match[2] ?? "").padEnd(7, "0")}`;
};

const isoSeconds = (when: Date) => when.toISOString().replace(/\.[0-9]{3}Z$/, "Z");
const randomNonce = () => {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
};

export interface NewSend {
  member: string;
  payer: string;
  payee: PaymentSend["payee"];
  amount: string;
  reference: string;
  settlement: Settlement;
  expiresIn?: number;
  now?: Date;
  nonce?: string;
}

export function newSend(input: NewSend): PaymentSend {
  const expiresIn = input.expiresIn ?? SEND_VALIDITY_SECONDS;
  if (!Number.isInteger(expiresIn) || expiresIn <= 0 || expiresIn > MAX_VALIDITY_SECONDS)
    throw new SendError("TooLong", "a send stays open for 1 second to 30 days");
  const now = new Date(Math.floor((input.now ?? new Date()).getTime() / 1000) * 1000);
  return checkSend({
    profile: PROFILE,
    type: SEND_TYPE,
    network: input.settlement.network,
    member: input.member,
    payer: input.payer,
    payee: { ...input.payee },
    amount: decimals(input.amount),
    currency: input.settlement.currency,
    settlement: { pool: input.settlement.pool, asset: input.settlement.asset },
    reference: input.reference,
    createdAt: isoSeconds(now),
    expiresAt: isoSeconds(new Date(now.getTime() + expiresIn * 1000)),
    nonce: input.nonce ?? randomNonce(),
  });
}

export async function signSend(send: PaymentSend, sign: MessageSigner): Promise<SignedSend> {
  return { send, signature: await sign(signedSendText(send)) };
}

export function verifySend(value: unknown, expected: Settlement, now = new Date()): { id: string; send: PaymentSend } {
  const signed = object(value, KEYS.signed, "signed send");
  const send = checkSend(signed.send);
  const signature = text(signed.signature, "signature", /^[A-Za-z0-9+/]{86}==$/);
  const message = signedSendText(send);
  if (!verifyMessage(send.payer, message, signature)) throw new SendError("BadSignature", "the payer did not sign this send");
  if (send.network !== expected.network) throw new SendError("WrongNetwork", `the send is for ${send.network}`);
  if (send.currency !== expected.currency) throw new SendError("WrongCurrency", "the send is in another asset");
  if (send.settlement.pool !== expected.pool) throw new SendError("WrongPool", "the send settles in another pool");
  if (send.settlement.asset !== expected.asset) throw new SendError("WrongAsset", "the send settles in another share");
  const created = seconds(send.createdAt);
  const expires = seconds(send.expiresAt);
  if (expires - created > MAX_VALIDITY_SECONDS) throw new SendError("TooLong", "a send stays open for 30 days at most");
  const at = now.getTime() / 1000;
  if (created > at + CLOCK_SKEW_SECONDS) throw new SendError("NotYetValid", "the send is dated in the future");
  if (at >= expires) throw new SendError("Expired", "the send has expired");
  return { id: sha256(message).toString("hex"), send };
}

export const encodeSignedSend = (signed: SignedSend) => toBase64Url(Buffer.from(canonicalize(signed)));
export function decodeSignedSend(encoded: string): unknown {
  if (!/^[A-Za-z0-9_-]+$/.test(encoded) || encoded.length > 8192) return malformed("not an encoded send");
  try {
    return JSON.parse(fromBase64Url(encoded).toString("utf8"));
  } catch {
    return malformed("not an encoded send");
  }
}
