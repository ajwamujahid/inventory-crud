import { database, missingProduct, parseId, readProduct, respond } from '../../../../lib/products';

export const runtime = 'nodejs';

export function GET(_request, { params }) {
  return respond(async () => {
    const id = parseId((await params).id);
    const [rows] = await database().execute(
      'SELECT id, name, sku, price, quantity FROM products WHERE id = ?', [id],
    );
    if (!rows.length) missingProduct();
    return Response.json(rows[0]);
  });
}

export function PUT(request, { params }) {
  return respond(async () => {
    const id = parseId((await params).id);
    const product = await readProduct(request);
    const [result] = await database().execute(
      'UPDATE products SET name = ?, sku = ?, price = ?, quantity = ? WHERE id = ?',
      [product.name, product.sku, product.price, product.quantity, id],
    );
    if (!result.affectedRows) missingProduct();
    return Response.json({ id, ...product });
  });
}

export function DELETE(_request, { params }) {
  return respond(async () => {
    const id = parseId((await params).id);
    const [result] = await database().execute('DELETE FROM products WHERE id = ?', [id]);
    if (!result.affectedRows) missingProduct();
    return new Response(null, { status: 204 });
  });
}
