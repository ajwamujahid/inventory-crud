'use client';

import { useEffect, useState } from 'react';

const empty = { name: '', sku: '', price: '', quantity: '' };
const amount = new Intl.NumberFormat('en-PK', { minimumFractionDigits: 2 });
const count = new Intl.NumberFormat('en-PK');

async function api(path = '', options) {
  const response = await fetch('/api/products' + path, options);
  if (response.status === 204) return;
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'The request failed.');
  return body;
}

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    setLoading(true);
    setLoadError('');
    try {
      setProducts(await api());
    } catch (problem) {
      setLoadError(problem.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function reset() {
    setEditing(null);
    setForm(empty);
  }

  async function save(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    setNotice('');
    try {
      const product = await api(editing ? '/' + editing : '', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, quantity: Number(form.quantity) }),
      });
      setProducts((current) => editing
        ? current.map((row) => row.id === editing ? product : row)
        : [product, ...current]);
      setNotice(editing ? 'Product updated.' : 'Product added.');
      reset();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setPending(false);
    }
  }

  function edit(product) {
    setEditing(product.id);
    setForm({ ...product, quantity: String(product.quantity) });
    setError('');
    setNotice('');
    document.getElementById('name').focus();
  }

  async function remove(product) {
    if (!window.confirm('Delete ' + product.name + '?')) return;
    setPending(true);
    setError('');
    setNotice('');
    try {
      await api('/' + product.id, { method: 'DELETE' });
      setProducts((current) => current.filter((row) => row.id !== product.id));
      if (editing === product.id) reset();
      setNotice('Product deleted.');
    } catch (problem) {
      setError(problem.message);
    } finally {
      setPending(false);
    }
  }

  function field(name) {
    return {
      id: name,
      value: form[name],
      required: true,
      onChange: (event) => setForm({ ...form, [name]: event.target.value }),
    };
  }

  const hasInventory = !loading && !loadError;
  const totalUnits = products.reduce((total, product) => total + product.quantity, 0);
  const outOfStock = products.filter((product) => product.quantity === 0).length;

  return (
    <>
      <div className="topbar">
        <div className="topbar-inner"><span className="brand-mark" aria-hidden="true" /> Inventory</div>
      </div>
      <main>
        <header className="page-heading">
          <h1>Stock overview</h1>
          <p>Manage products, prices, and stock levels.</p>
        </header>
        <dl className="metrics">
          <div><dt>Products</dt><dd>{hasInventory ? count.format(products.length) : '—'}</dd></div>
          <div><dt>Units in stock</dt><dd>{hasInventory ? count.format(totalUnits) : '—'}</dd></div>
          <div><dt>Out of stock</dt><dd>{hasInventory ? count.format(outOfStock) : '—'}</dd></div>
        </dl>
        <div className="workspace">
          <section className="panel editor" aria-labelledby="editor">
            <h2 id="editor">{editing ? 'Edit product' : 'Add product'}</h2>
            <form onSubmit={save}>
              <fieldset disabled={pending || loading || Boolean(loadError)}>
                <label htmlFor="name">Product name</label>
                <input {...field('name')} maxLength={120} placeholder="Desk lamp" />
                <label htmlFor="sku">SKU</label>
                <input {...field('sku')} maxLength={40} pattern="[A-Za-z0-9][A-Za-z0-9._\-]{0,39}" placeholder="LAMP-01" />
                <div className="form-row">
                  <div>
                    <label htmlFor="price">Unit price</label>
                    <input {...field('price')} inputMode="decimal" pattern="[0-9]{1,8}(\.[0-9]{1,2})?" placeholder="0.00" />
                  </div>
                  <div>
                    <label htmlFor="quantity">Quantity</label>
                    <input {...field('quantity')} type="number" min="0" max="4294967295" step="1" placeholder="0" />
                  </div>
                </div>
                <div className="actions">
                  <button className="primary">{editing ? 'Save changes' : 'Add product'}</button>
                  {editing && <button type="button" onClick={reset}>Cancel</button>}
                </div>
              </fieldset>
            </form>
            {error && <p className="error" role="alert">{error}</p>}
            {notice && <p className="notice" role="status">{notice}</p>}
          </section>
          <section className="panel products" aria-labelledby="products">
            <div className="section-heading">
              <h2 id="products">Products</h2>
              {!loading && !loadError && <span>{products.length} {products.length === 1 ? 'product' : 'products'}</span>}
            </div>
            {loading && <p className="empty" role="status">Loading inventory…</p>}
            {loadError && <div className="empty"><p className="error" role="alert">{loadError}</p><button onClick={load}>Try again</button></div>}
            {!loading && !loadError && (products.length === 0 ? (
              <div className="empty"><span className="empty-mark" aria-hidden="true" /><strong>No products yet</strong><p>Add your first product using the form.</p></div>
            ) : (
              <div className="table-scroll">
                <table>
                  <thead><tr><th scope="col">Product</th><th scope="col">Unit price</th><th scope="col">Stock</th><th scope="col">Actions</th></tr></thead>
                  <tbody>{products.map((product) => (
                    <tr key={product.id}>
                      <th scope="row"><strong>{product.name}</strong><small>{product.sku}</small></th>
                      <td>{amount.format(product.price)}</td>
                      <td><span className={product.quantity === 0 ? 'stock stock-empty' : 'stock'}>{product.quantity === 0 ? 'Out of stock' : count.format(product.quantity)}</span></td>
                      <td><div className="actions">
                        <button disabled={pending} aria-label={'Edit ' + product.name} onClick={() => edit(product)}>Edit</button>
                        <button className="delete" disabled={pending} aria-label={'Delete ' + product.name} onClick={() => remove(product)}>Delete</button>
                      </div></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ))}
          </section>
        </div>
      </main>
    </>
  );
}
