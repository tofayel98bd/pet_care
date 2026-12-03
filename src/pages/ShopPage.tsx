import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Package, Plus, Search, ShoppingBag, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';

interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  imageBase64: string;
  description: string;
}

const CATEGORIES = ['All', 'Food', 'Medicine', 'Accessory', 'Toys'];

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400';

export function ShopPage() {
  const { items, addItem, updateQuantity, removeItem, clearCart, totalAmount, itemCount } =
    useCart();
  const { user } = useAuth();
  const { t, lang } = usePreferences();
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');

  // Checkout state
  const [name, setName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'SSLCommerz'>('COD');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.fullName || '');
      setPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    apiFetch<Product[]>('/api/shop/products')
      .then((list) => setProducts(list))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const catOk = category === 'All' || p.category.toLowerCase() === category.toLowerCase();
      const q = search.trim().toLowerCase();
      const qOk =
        !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, category, search]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setCheckoutError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        transactionId?: string;
        message?: string;
      }>('/api/shop/checkout', {
        method: 'POST',
        body: JSON.stringify({
          name,
          phone,
          location: address,
          paymentMethod,
          items: items.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity })),
        }),
      });
      if (!res.success) {
        setCheckoutError(res.message || 'Checkout failed.');
        return;
      }
      clearCart();
      navigate(`/thank-you?type=order&ref=${encodeURIComponent(res.transactionId || '')}`);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
            {t('shpKicker')}
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            {t('shpTitle')}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t('shpSubtitle')}</p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('shpSearchPlaceholder')}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="mt-6 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`rounded-lg border px-3.5 py-1.5 text-sm font-semibold transition ${
              category === c
                ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-600 dark:bg-teal-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Product Grid */}
        <div className="lg:col-span-2">
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-72 rounded-xl border border-slate-200 bg-white p-5 opacity-60 dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি।' : 'No products match your filter criteria.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('All');
                  setSearch('');
                }}
                className="mt-3 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                {lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset filters'}
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {filtered.map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex h-44 items-center justify-center bg-slate-100 dark:bg-slate-800">
                    {product.imageBase64 ? (
                      <img
                        src={product.imageBase64}
                        alt={product.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="h-10 w-10 text-slate-400" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {product.category} · {product.quantity} in stock
                      </p>
                      <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                        {product.name}
                      </h2>
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                        {product.description}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                      <span className="font-mono text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {product.price.toLocaleString()} BDT
                      </span>
                      <button
                        type="button"
                        disabled={product.quantity <= 0}
                        onClick={() =>
                          addItem({
                            id: product.id,
                            name: product.name,
                            category: product.category,
                            price: product.price,
                            image: product.imageBase64,
                          })
                        }
                        className="rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500"
                      >
                        {product.quantity > 0 ? t('shpAddToCart') : t('shpOutOfStock')}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Cart & Checkout Column */}
        <aside className="self-start rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <ShoppingBag className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              <span>
                {t('shpCartTitle')} ({itemCount})
              </span>
            </h2>
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
              >
                {lang === 'bn' ? 'মুছুন' : 'Clear'}
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {lang === 'bn'
                ? 'চেকআউট শুরু করতে ক্যাটালগ থেকে পণ্য যোগ করুন।'
                : 'Add items from the catalog to start checkout.'}
            </p>
          ) : (
            <>
              <ul className="divide-y divide-slate-100 py-2 dark:divide-slate-800">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.name}
                      </p>
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {(item.price * item.quantity).toLocaleString()} BDT
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="ml-1 rounded p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between border-t border-slate-200 py-4 dark:border-slate-800">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {lang === 'bn' ? 'সর্বমোট' : 'Total'}
                </span>
                <span className="font-mono text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {totalAmount.toLocaleString()} BDT
                </span>
              </div>

              <form
                onSubmit={handleCheckout}
                className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800"
              >
                {checkoutError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                    {checkoutError}
                  </div>
                )}
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={lang === 'bn' ? 'প্রাপকের পূর্ণ নাম' : 'Recipient full name'}
                  className={INPUT_CLASS}
                />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={lang === 'bn' ? 'ফোন নম্বর' : 'Phone number'}
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={lang === 'bn' ? 'ডেলিভারি ঠিকানা' : 'Delivery address'}
                  className={INPUT_CLASS}
                />

                <div className="grid grid-cols-2 gap-2">
                  {(['COD', 'SSLCommerz'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        paymentMethod === method
                          ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-300'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {method === 'COD' ? 'Cash on Delivery' : 'SSLCommerz Pay'}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  {submitting
                    ? lang === 'bn' ? 'অর্ডার প্রসেস হচ্ছে...' : 'Processing Order...'
                    : lang === 'bn' ? 'অর্ডার কনফার্ম করুন' : 'Place Order'}
                </button>
              </form>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
