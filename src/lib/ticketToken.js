import { createHmac, timingSafeEqual } from 'node:crypto';

const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

const sign = (data, secret) =>
  createHmac('sha256', secret).update(data).digest();

function requireSecret(secret) {
  if (typeof secret !== 'string' || secret.length < 16) {
    throw new TypeError(
      'TICKET_TOKEN_SECRET must be a string of at least 16 characters',
    );
  }
}

export function signTicketToken(reference, secret, { now = Date.now } = {}) {
  requireSecret(secret);

  if (typeof reference !== 'string' || !reference.trim()) {
    throw new TypeError('A booking reference is required');
  }

  const header = encode({ alg: 'HS256', typ: 'TKT' });
  const payload = encode({
    reference,
    iat: Math.floor(now() / 1000),
  });

  const signature = sign(`${header}.${payload}`, secret).toString('base64url');

  return `${header}.${payload}.${signature}`;
}

export function verifyTicketToken(token, secret) {
  requireSecret(secret);

  if (typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;

  try {
    const parsedHeader = JSON.parse(
      Buffer.from(header, 'base64url').toString(),
    );

    if (parsedHeader.alg !== 'HS256' || parsedHeader.typ !== 'TKT') {
      return null;
    }

    const expected = sign(`${header}.${payload}`, secret);
    const actual = Buffer.from(signature, 'base64url');

    if (
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected)
    ) {
      return null;
    }

    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());

    if (
      typeof claims.reference !== 'string' ||
      !claims.reference.trim() ||
      !Number.isInteger(claims.iat) ||
      claims.iat <= 0 ||
      Object.keys(claims).length !== 2
    ) {
      return null;
    }

    return claims;
  } catch {
    return null;
  }
}
