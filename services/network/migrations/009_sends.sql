-- Payer-initiated sends to an Umbu tag. They live in the requests table so
-- quote, relay, audit and receipts stay the same path; kind tells them apart.
ALTER TABLE requests ADD COLUMN kind text NOT NULL DEFAULT 'request' CHECK (kind IN ('request', 'send'));
CREATE INDEX requests_kind_payee ON requests (payee, kind, status);
