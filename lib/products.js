import 'server-only';
import mysql from 'mysql2/promise';

let pool;

export function database() {
  if (!pool) {
    const uri = process.env.MYSQL_URL;
    if (!uri) throw new Error('MYSQL_URL is required');
    pool = mysql.createPool({
      uri,
      connectionLimit: 4,
      connectTimeout: 5000,
      ssl: process.env.MYSQL_TLS === 'true'
        ? { rejectUnauthorized: true, verifyIdentity: true, ca: process.env.MYSQL_CA }
        : undefined,
    });
  }
  return pool;
}

export function parseId(value) {
  if (!/^[1-9]\d{0,9}$/.test(value) || Number(value) > 4294967295) {
    throw new RequestError(400, 'Invalid product ID.');
  }
  return Number(value);
}

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function readProduct(request) {
  const input = await request.json().catch(() => null);
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const sku = typeof input?.sku === 'string' ? input.sku.trim().toUpperCase() : '';
  const { price, quantity } = input ?? {};
  if (!name || name.length > 120 || !/^[A-Z0-9][A-Z0-9._-]{0,39}$/.test(sku)) {
    throw new RequestError(400, 'Enter a name and a valid SKU.');
  }
  if (typeof price !== 'string' || !/^\d{1,8}(\.\d{1,2})?$/.test(price)) {
    throw new RequestError(400, 'Enter a valid price with up to two decimal places.');
  }
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 4294967295) {
    throw new RequestError(400, 'Enter a valid whole-number quantity.');
  }
  return { name, sku, price: Number(price).toFixed(2), quantity };
}

export function missingProduct() {
  throw new RequestError(404, 'Product not found.');
}

export async function respond(action) {
  try {
    return await action();
  } catch (error) {
    if (error instanceof RequestError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (error.code === 'ER_DUP_ENTRY') {
      return Response.json({ error: 'A product already uses this SKU.' }, { status: 409 });
    }
    console.error('Product database operation failed:', error.code ?? error.name);
    return Response.json({ error: 'Unable to access inventory. Try again.' }, { status: 500 });
  }
}
