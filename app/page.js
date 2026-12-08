'use client';

import { useEffect, useRef, useState } from 'react';

const pageSizes = [10, 25, 50, 100];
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
  const [tableError, setTableError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [onlyOutOfStock, setOnlyOutOfStock] = useState(false);
  const editor = useRef(null);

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
      if (!editing) setPage(1);
      setNotice(editing ? 'Product updated.' : 'Product added.');
      editor.current.close();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setPending(false);
    }
  }

  function openEditor(product) {
    setEditing(product?.id ?? null);
    setForm(product ? { ...product, quantity: String(product.quantity) } : empty);
    setError('');
    setNotice('');
    editor.current.showModal();
    editor.current.querySelector('#name').focus();
  }

  async function remove(product) {
    if (!window.confirm('Delete ' + product.name + '?')) return;
    setPending(true);
    setTableError('');
    setNotice('');
    try {
      await api('/' + product.id, { method: 'DELETE' });
      setProducts((current) => current.filter((row) => row.id !== product.id));
      setNotice('Product deleted.');
    } catch (problem) {
      setTableError(problem.message);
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

  const query = search.trim().toLowerCase();
  const visibleProducts = products.filter((product) =>
    (!onlyOutOfStock || product.quantity === 0)
    && (product.name.toLowerCase().includes(query) || product.sku.toLowerCase().includes(query)),
  );

  const pageCount = Math.max(1, Math.ceil(visibleProducts.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const offset = (currentPage - 1) * pageSize;
  const pageProducts = visibleProducts.slice(offset, offset + pageSize);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark" aria-hidden="true">◈</span> Inventory</div>
        <nav aria-label="Inventory views">
          <button className="nav-item" aria-pressed={!onlyOutOfStock} onClick={() => { setOnlyOutOfStock(false); setPage(1); }}>
            <span aria-hidden="true">▦</span> All products
          </button>
          <button className="nav-item" aria-pressed={onlyOutOfStock} onClick={() => { setOnlyOutOfStock(true); setPage(1); }}>
            <span aria-hidden="true">◷</span> Out of stock
          </button>
        </nav>
      </aside>
      <main>
        <header className="hero">
          <div className="hero-art" aria-hidden="true"><i /><i /><i /></div>
          <div className="hero-content">
            <h1>Stock overview</h1>
            <p>Manage your products, prices, and stock levels.</p>
            <button className="primary" disabled={!hasInventory || pending} onClick={() => openEditor()}>
              <span aria-hidden="true">＋</span> Add product
            </button>
          </div>
        </header>
        <dl className="metrics">
          <div><dt><span className="metric-icon" aria-hidden="true">▦</span>Products</dt><dd>{hasInventory ? count.format(products.length) : '—'}</dd></div>
          <div><dt><span className="metric-icon mint" aria-hidden="true">↗</span>Units in stock</dt><dd>{hasInventory ? count.format(totalUnits) : '—'}</dd></div>
          <div><dt><span className="metric-icon amber" aria-hidden="true">◷</span>Out of stock</dt><dd>{hasInventory ? count.format(outOfStock) : '—'}</dd></div>
        </dl>
        <section className="products" aria-labelledby="products">
          <div className="section-heading">
            <div className="list-title">
              <h2 id="products">{onlyOutOfStock ? 'Out of stock' : 'Products'}</h2>
              {hasInventory && <span className="result-count">{count.format(visibleProducts.length)}</span>}
            </div>
            <div className="search">
              <input type="search" aria-label="Search products by name or SKU" placeholder="Search name or SKU" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
            </div>
          </div>
          {notice && <p className="notice feedback" role="status">{notice}</p>}
          {tableError && <p className="error feedback" role="alert">{tableError}</p>}
          {loading && <p className="empty" role="status">Loading inventory…</p>}
          {loadError && <div className="empty"><p className="error" role="alert">{loadError}</p><button onClick={load}>Try again</button></div>}
          {hasInventory && (visibleProducts.length === 0 ? (
            <div className="empty">
              <span className="empty-mark" aria-hidden="true">▦</span>
              <strong>{query ? 'No matching products' : onlyOutOfStock ? 'Nothing is out of stock' : 'No products yet'}</strong>
              {query && <button onClick={() => { setSearch(''); setPage(1); }}>Clear search</button>}
              {!query && !onlyOutOfStock && <p>Add a product to start tracking inventory.</p>}
            </div>
          ) : (
            <div className="table-scroll" tabIndex={0} role="region" aria-label="Product table">
              <table>
                <thead><tr><th scope="col">Product</th><th scope="col">Unit price</th><th scope="col">Stock</th><th scope="col">Actions</th></tr></thead>
                <tbody>{pageProducts.map((product) => (
                  <tr key={product.id}>
                    <th scope="row">
                      <div className="product-name"><span aria-hidden="true">{product.name.slice(0, 1).toUpperCase()}</span><div><strong>{product.name}</strong><small>{product.sku}</small></div></div>
                    </th>
                    <td>{amount.format(product.price)}</td>
                    <td><span className={product.quantity === 0 ? 'stock stock-empty' : 'stock'}>{product.quantity === 0 ? 'Out of stock' : count.format(product.quantity)}</span></td>
                    <td><div className="actions">
                      <button className="row-action" disabled={pending} aria-label={'Edit ' + product.name} onClick={() => openEditor(product)}>Edit</button>
                      <button className="row-action delete" disabled={pending} aria-label={'Delete ' + product.name} onClick={() => remove(product)}>Delete</button>
                    </div></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ))}
          {hasInventory && visibleProducts.length > 0 && (
            <nav className="pagination" aria-label="Product pages">
              <div className="page-controls">
                <span role="status">Showing <strong>{count.format(offset + 1)}–{count.format(offset + pageProducts.length)}</strong> of <strong>{count.format(visibleProducts.length)}</strong> products</span>
                <label>Rows
                  <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>
                    {pageSizes.map((size) => <option key={size}>{size}</option>)}
                  </select>
                </label>
              </div>
              <div className="page-controls">
                <button aria-label="First page" disabled={currentPage === 1} onClick={() => setPage(1)}>«</button>
                <button aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>‹</button>
                {[...new Set([1, Math.max(1, currentPage - 1), currentPage, Math.min(pageCount, currentPage + 1), pageCount])].map((number, index, pages) => (
                  <span className="page-number" key={number}>
                    {index > 0 && number - pages[index - 1] > 1 && <span aria-hidden="true">…</span>}
                    <button aria-label={'Page ' + number} aria-current={number === currentPage ? 'page' : undefined} onClick={() => setPage(number)}>{number}</button>
                  </span>
                ))}
                <button aria-label="Next page" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>›</button>
                <button aria-label="Last page" disabled={currentPage === pageCount} onClick={() => setPage(pageCount)}>»</button>
                <form key={currentPage} onSubmit={(event) => {
                  event.preventDefault();
                  setPage(Number(new FormData(event.currentTarget).get('page')));
                }}>
                  <label>Go to <input name="page" type="number" required min={1} max={pageCount} defaultValue={currentPage} /></label>
                </form>
              </div>
            </nav>
          )}
        </section>
      </main>
      <dialog ref={editor} className="editor" aria-labelledby="editor-title"
        onCancel={(event) => { if (pending) event.preventDefault(); }}
        onClose={() => { reset(); setError(''); }}>
        <div className="editor-heading">
          <h2 id="editor-title">{editing ? 'Edit product' : 'Add product'}</h2>
          <button type="button" aria-label="Close product form" disabled={pending} onClick={() => editor.current.close()}>×</button>
        </div>
        <form onSubmit={save}>
          <fieldset disabled={pending}>
            <label htmlFor="name">Product name</label>
            <input {...field('name')} maxLength={120} placeholder="Desk lamp" />
            <label htmlFor="sku">SKU</label>
            <input {...field('sku')} maxLength={40} pattern={String.raw`[A-Za-z0-9][A-Za-z0-9._\-]{0,39}`} placeholder="LAMP-01" />
            <div className="form-row">
              <div>
                <label htmlFor="price">Unit price</label>
                <input {...field('price')} inputMode="decimal" pattern={String.raw`[0-9]{1,8}(\.[0-9]{1,2})?`} placeholder="0.00" />
              </div>
              <div>
                <label htmlFor="quantity">Quantity</label>
                <input {...field('quantity')} type="number" min="0" max="4294967295" step="1" placeholder="0" />
              </div>
            </div>
            <div className="actions">
              <button type="button" onClick={() => editor.current.close()}>Cancel</button>
              <button className="primary">{pending ? 'Saving…' : editing ? 'Save changes' : 'Add product'}</button>
            </div>
          </fieldset>
          {error && <p className="error" role="alert">{error}</p>}
        </form>
      </dialog>
    </div>
  );
}
