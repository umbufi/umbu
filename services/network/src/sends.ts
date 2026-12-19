// Payer-initiated sends to an Umbu tag. The payer looks the tag up, signs
// the send, and pays it on the same quote, relay and audit path as a request.
// Only that payer can pay it. The payee sees it once it is paid.
import { type SignedSend, SendError, verifySend } from "../../../packages/sdk/src/sends.ts";
import { parseTag } from "../../../packages/sdk/src/tags.ts";
import { type AppParts, ownAccount } from "./app.ts";
import { HttpError, type Route } from "./http.ts";
import { ID, type RequestRow, statusOf } from "./requests.ts";

/** How many sends one payer can start in a day. */
export const PAYS_PER_DAY = 100;
const BAD_TAG = "a tag is 3 to 20 lowercase letters, digits or _, starting with a letter";

export function sendRoutes({ db, deployment, now }: AppParts): Route[] {
  const knownMember = (member: unknown) => deployment.members.members.some((known) => known.id === member);
  const admitted = async (account: string) =>
    (await db.query("SELECT 1 FROM accounts WHERE account = $1 AND status = 'admitted' AND blocked_at IS NULL", [account])).length === 1;

  const lookup: Route = {
    method: "GET",
    path: "/v1/tags/{tag}",
    auth: true,
    handle: async (ctx) => {
      const tag = parseTag(ctx.params.tag);
      if (!tag) throw new HttpError(400, "BadTag", BAD_TAG);
      const [holder] = await db.query<{ account: string }>(
        `SELECT t.account FROM tags t JOIN accounts a ON a.account = t.account
         WHERE t.tag = $1 AND a.status = 'admitted' AND a.blocked_at IS NULL`,
        [tag],
      );
      if (!holder) throw new HttpError(404, "UnknownTag", "no account has this tag");
      return { body: { tag, account: holder.account } };
    },
  };

  const publish: Route = {
    method: "POST",
    path: "/v1/sends",
    auth: true,
    handle: async (ctx) => {
      const body = await ctx.body();
      let checked;
      try {
        checked = verifySend(body, deployment.settlement, now());
      } catch (error) {
        if (error instanceof SendError) throw new HttpError(400, error.code, error.message);
        throw error;
      }
      const { id, send } = checked;
      ownAccount(ctx, send.payer);
      if (!knownMember(send.member)) throw new HttpError(400, "UnknownMember", "member is not a member of this network");
      if (!(await admitted(send.payer))) throw new HttpError(409, "PayerNotAdmitted", "activate the account before paying");
      if (!(await admitted(send.payee.account))) throw new HttpError(409, "PayeeNotAdmitted", "the payee cannot receive private payments");
      if (send.payer === send.payee.account) throw new HttpError(409, "OwnRequest", "an account cannot pay itself");
      const [holder] = await db.query<{ account: string }>("SELECT account FROM tags WHERE tag = $1", [send.payee.tag]);
      if (!holder || holder.account !== send.payee.account) throw new HttpError(404, "UnknownTag", "no account has this tag");
      const at = now();
      const [{ count }] = await db.query<{ count: number }>("SELECT count(*)::int AS count FROM requests WHERE kind = 'send' AND payer = $1 AND created_at > $2", [
        send.payer,
        new Date(at.getTime() - 86_400_000),
      ]);
      if (count >= PAYS_PER_DAY) throw new HttpError(429, "TooManySent", `an account can start ${PAYS_PER_DAY} sends a day`);
      const signed = body as SignedSend;
      const inserted = await db.query(
        `INSERT INTO requests (id, payee, member, amount, signed, expires_at, status, payer, kind)
         VALUES ($1, $2, $3, $4, $5, $6, 'open', $7, 'send') ON CONFLICT DO NOTHING RETURNING id`,
        [id, send.payee.account, send.member, send.amount, JSON.stringify({ send: signed.send, signature: signed.signature }), send.expiresAt, send.payer],
      );
      const [row] = await db.query<RequestRow>("SELECT * FROM requests WHERE id = $1", [id]);
      return { status: inserted.length ? 201 : 200, body: viewOfSend(row, now()) };
    },
  };

  const get: Route = {
    method: "GET",
    path: "/v1/sends/{id}",
    auth: true,
    handle: async (ctx) => {
      if (!ID.test(ctx.params.id)) throw new HttpError(404, "NotFound", "no such send");
      const [row] = await db.query<RequestRow>("SELECT * FROM requests WHERE id = $1 AND kind = 'send'", [ctx.params.id]);
      if (!row) throw new HttpError(404, "NotFound", "no such send");
      if (ctx.account !== row.payer && ctx.account !== row.payee) throw new HttpError(403, "NotAParty", "only the payer and the payee see this send");
      return { body: viewOfSend(row, now()) };
    },
  };

  const received: Route = {
    method: "GET",
    path: "/v1/accounts/{account}/received",
    auth: true,
    handle: async (ctx) => {
      const account = ownAccount(ctx, ctx.params.account);
      const rows = await db.query<RequestRow & { payer_tag: string | null }>(
        `SELECT r.*, t.tag AS payer_tag FROM requests r
         LEFT JOIN tags t ON t.account = r.payer
         WHERE r.kind = 'send' AND r.payee = $1 AND r.status = 'paid'
         ORDER BY r.paid_at DESC LIMIT 50`,
        [account],
      );
      return {
        body: {
          sends: rows.map((row) => ({
            id: row.id,
            amount: row.amount,
            reference: (row.signed as unknown as SignedSend).send.reference,
            from: row.payer_tag,
            paidAt: row.paid_at?.toISOString() ?? null,
            transaction: row.payment_tx,
          })),
        },
      };
    },
  };

  return [lookup, publish, get, received];
}

export function viewOfSend(row: RequestRow, at: Date) {
  const signed = row.signed as unknown as SignedSend;
  return {
    id: row.id,
    status: statusOf(row, at),
    send: signed,
    paidAt: row.paid_at?.toISOString() ?? null,
    transaction: row.payment_tx,
  };
}
