import { database, readProduct, respond } from '../../../lib/products';

export const runtime = 'nodejs';

export function GET() {
  return respond(async () => {
    const [products] = await database().execute(
      'SELECT id, name, sku, price, quantity FROM products ORDER BY id DESC',
    );
    return Response.json(products);
  });
}

export function POST(request) {
  return respond(async () => {
    const product = await readProduct(request);
    const [result] = await database().execute(
      'INSERT INTO products (name, sku, price, quantity) VALUES (?, ?, ?, ?)',
      [product.name, product.sku, product.price, product.quantity],
    );
    return Response.json({ id: result.insertId, ...product }, { status: 201 });
  });
}
