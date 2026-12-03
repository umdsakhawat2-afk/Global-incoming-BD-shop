import React, { useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Check, Eye, EyeOff, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { db, handleFirestoreError, OperationType, storage } from '../../lib/firebase';
import { ASSET_IMAGES } from '../../lib/seedData';
import { DIGITAL_SERVICE_GROUPS, type Category, type Order, type Product } from '../../types/domain';

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 120) || `item-${Date.now()}`
  );
}

export function AdminProductsPanel() {
  const { products, categories, settings, notify } = usePlatform();
  const sym = settings.currencySymbol || '৳';
  const formRef = useRef<HTMLFormElement | null>(null);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'product' | 'service'>('product');
  const [category, setCategory] = useState('Smart Wearables');
  const [serviceGroup, setServiceGroup] = useState<string>(DIGITAL_SERVICE_GROUPS[0]);
  const [price, setPrice] = useState('1500');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [stock, setStock] = useState('50');
  const [deliveryTime, setDeliveryTime] = useState('48 Hours');
  const [imageUrl, setImageUrl] = useState<string>(ASSET_IMAGES.smartwatch);
  const [description, setDescription] = useState('');
  const [featuresText, setFeaturesText] = useState('Verified Quality, Dedicated Support');
  const [featured, setFeatured] = useState(true);
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);

  const resetForm = () => {
    setEditingProduct(null);
    setTitle('');
    setKind('product');
    setCategory('Smart Wearables');
    setServiceGroup(DIGITAL_SERVICE_GROUPS[0]);
    setPrice('1500');
    setCompareAtPrice('');
    setStock('50');
    setDeliveryTime('48 Hours');
    setImageUrl(ASSET_IMAGES.smartwatch);
    setDescription('');
    setFeaturesText('Verified Quality, Dedicated Support');
    setFeatured(true);
    setActive(true);
  };

  const startEditing = (product: Product) => {
    setEditingProduct(product);
    setTitle(product.title);
    setKind(product.kind);
    setCategory(product.category || 'General');
    setServiceGroup(product.serviceGroup || DIGITAL_SERVICE_GROUPS[0]);
    setPrice(String(product.price));
    setCompareAtPrice(
      product.compareAtPrice !== undefined && product.compareAtPrice > 0
        ? String(product.compareAtPrice)
        : '',
    );
    setStock(String(product.stock ?? 0));
    setDeliveryTime(product.deliveryTime || '48 Hours');
    setImageUrl(product.imageUrl || ASSET_IMAGES.smartwatch);
    setDescription(product.description || '');
    setFeaturesText((product.features || []).join(', '));
    setFeatured(Boolean(product.featured));
    setActive(Boolean(product.active));
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleStorageUpload = async (file: File) => {
    setBusy(true);
    try {
      const storageRef = ref(storage, `products/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '')}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setImageUrl(url);
      notify('Image uploaded to Firebase Storage.', 'success');
    } catch {
      notify('Firebase Storage upload unavailable — paste an image URL or select a studio asset.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim().slice(0, 120);
    const numPrice = Number(price);
    const numStock = Math.max(0, Number(stock || 0));
    if (cleanTitle.length < 2 || !Number.isFinite(numPrice) || numPrice < 1 || numPrice > 1000000) {
      notify('Enter a valid title and price (1 - 1,000,000).', 'error');
      return;
    }
    if (description.trim().length < 5) {
      notify('Description must be at least 5 characters.', 'error');
      return;
    }

    const cleanCategory =
      (kind === 'service' ? category.trim() || serviceGroup : category.trim() || 'General').slice(0, 60);
    if (cleanCategory.length < 2) {
      notify('Category must be at least 2 characters.', 'error');
      return;
    }

    const parsedCompare = compareAtPrice.trim() ? Number(compareAtPrice) : null;
    if (parsedCompare !== null && (!Number.isFinite(parsedCompare) || parsedCompare < 0 || parsedCompare > 2000000)) {
      notify('Compare price must be between 0 and 2,000,000.', 'error');
      return;
    }

    setBusy(true);
    const features = featuresText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);

    if (editingProduct) {
      const prodRef = doc(db, 'products', editingProduct.id);
      const updatePayload: Record<string, unknown> = {
        title: cleanTitle,
        slug: `${slugify(cleanTitle)}-${editingProduct.id.slice(0, 4).toLowerCase()}`,
        category: cleanCategory,
        kind,
        price: numPrice,
        stock: numStock,
        deliveryTime: deliveryTime.trim().slice(0, 60) || '48 Hours',
        imageUrl: imageUrl.trim().slice(0, 600) || ASSET_IMAGES.smartwatch,
        description: description.trim().slice(0, 1500),
        features,
        active,
        featured,
        updatedAt: serverTimestamp(),
        serviceGroup: kind === 'service' ? serviceGroup : deleteField(),
        compareAtPrice: parsedCompare !== null && parsedCompare > 0 ? parsedCompare : deleteField(),
      };

      try {
        await updateDoc(prodRef, updatePayload);
        resetForm();
        notify(`"${cleanTitle}" updated successfully!`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `products/${editingProduct.id}`);
      } finally {
        setBusy(false);
      }
      return;
    }

    const prodRef = doc(collection(db, 'products'));
    const now = serverTimestamp();

    const payload: Record<string, unknown> = {
      title: cleanTitle,
      slug: `${slugify(cleanTitle)}-${prodRef.id.slice(0, 4).toLowerCase()}`,
      category: cleanCategory,
      kind,
      price: numPrice,
      stock: numStock,
      deliveryTime: deliveryTime.trim().slice(0, 60) || '48 Hours',
      imageUrl: imageUrl.trim().slice(0, 600) || ASSET_IMAGES.smartwatch,
      description: description.trim().slice(0, 1500),
      features,
      active: true,
      featured,
      createdAt: now,
      updatedAt: now,
    };

    if (kind === 'service') {
      payload.serviceGroup = serviceGroup;
    }
    if (parsedCompare !== null && parsedCompare > 0) {
      payload.compareAtPrice = parsedCompare;
    }

    try {
      await setDoc(prodRef, payload);
      resetForm();
      notify(`"${cleanTitle}" published live to storefront!`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `products/${prodRef.id}`);
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (id: string, current: boolean) => {
    try {
      await updateDoc(doc(db, 'products', id), {
        active: !current,
        updatedAt: serverTimestamp(),
      });
      if (editingProduct?.id === id) {
        setActive(!current);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
    }
  };

  const removeProduct = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'products', id));
      if (editingProduct?.id === id) {
        resetForm();
      }
      notify('Product removed.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      <form
        ref={formRef}
        onSubmit={handleSubmitProduct}
        className={`bg-white border rounded-2xl p-4 sm:p-6 space-y-4 shadow-sm transition-colors ${
          editingProduct ? 'border-[var(--brand-primary)]' : 'border-slate-200/80'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            {editingProduct
              ? `Edit Listing: ${editingProduct.title}`
              : 'Add & Auto-Publish Product / Digital Service'}
          </h2>
          {editingProduct && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 hover:bg-slate-200 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Listing Type</label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as 'product' | 'service')}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            >
              <option value="product">E-Commerce Product</option>
              <option value="service">Authorized Digital Service</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Product or service name"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {kind === 'service' ? 'Digital Service Section' : 'Category'}
            </label>
            {kind === 'service' ? (
              <select
                value={serviceGroup}
                onChange={(e) => setServiceGroup(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              >
                {DIGITAL_SERVICE_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                list="admin-cat-options"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            )}
            <datalist id="admin-cat-options">
              {categories.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Price ({sym})</label>
            <input
              type="number"
              required
              min={1}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Compare Price</label>
            <input
              type="number"
              min={0}
              value={compareAtPrice}
              onChange={(e) => setCompareAtPrice(e.target.value)}
              placeholder="Optional"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Stock</label>
            <input
              type="number"
              min={0}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Delivery SLA</label>
            <input
              type="text"
              maxLength={60}
              value={deliveryTime}
              onChange={(e) => setDeliveryTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Image URL or Upload</label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={600}
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
              <label className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleStorageUpload(file);
                  }}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Key Features (comma separated)</label>
            <input
              type="text"
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
          <textarea
            rows={2}
            required
            maxLength={1500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe specifications, deliverables, and compliance..."
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[var(--brand-primary)]"
              />
              Feature on Homepage
            </label>
            {editingProduct && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="accent-emerald-600"
                />
                Published Live
              </label>
            )}
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
          >
            {editingProduct ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {editingProduct ? 'Save Changes' : 'Publish Live'}
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900">Published Catalog ({products.length})</h3>
          <span className="text-[11px] font-medium text-slate-400">Edit · Visibility · Cut</span>
        </div>

        {/* Mobile compact list with pinned side actions */}
        <div className="md:hidden divide-y divide-slate-100">
          {products.map((p) => {
            const isEditingThis = editingProduct?.id === p.id;
            return (
              <div
                key={p.id}
                className={`py-3 flex items-center justify-between gap-3 ${
                  isEditingThis ? 'bg-[var(--brand-soft)] -mx-2 px-2 rounded-xl' : ''
                }`}
              >
                <div className="min-w-0 flex-1 flex items-start gap-2.5">
                  <img
                    src={p.imageUrl || ASSET_IMAGES.smartwatch}
                    alt={p.title}
                    loading="lazy"
                    className="w-10 h-10 rounded-xl object-cover border border-slate-200 bg-slate-50 shrink-0 mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-900 line-clamp-2 leading-snug">
                      {p.title}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {p.kind === 'service' ? 'Service' : 'Product'} · {p.serviceGroup || p.category}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 text-xs">
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {sym}
                        {p.price.toLocaleString()}
                      </span>
                      <span className={p.active ? 'text-emerald-600 text-[11px] font-medium' : 'text-slate-400 text-[11px]'}>
                        · {p.active ? 'Published' : 'Hidden'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEditing(p)}
                    className="p-2 rounded-lg bg-[var(--brand-soft)] border border-[var(--brand-border)] text-[var(--brand-text)] hover:bg-[var(--brand-deep)] hover:text-white cursor-pointer"
                    title={`Edit ${p.title}`}
                    aria-label={`Edit ${p.title}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleActive(p.id, p.active)}
                    className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-200 cursor-pointer"
                    title={p.active ? 'Hide product' : 'Publish product'}
                    aria-label={p.active ? `Hide ${p.title}` : `Publish ${p.title}`}
                  >
                    {p.active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeProduct(p.id)}
                    className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer"
                    title={`Cut / remove ${p.title}`}
                    aria-label={`Delete ${p.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop full table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-semibold">Title</th>
                <th className="py-2 pr-4 font-semibold">Type</th>
                <th className="py-2 pr-4 font-semibold">Group / Category</th>
                <th className="py-2 pr-4 text-right font-semibold">Price</th>
                <th className="py-2 pr-4 font-semibold">Visibility</th>
                <th className="py-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr
                  key={p.id}
                  className={`border-b border-slate-100 ${
                    editingProduct?.id === p.id ? 'bg-[var(--brand-soft)]' : ''
                  }`}
                >
                  <td className="py-2.5 pr-4 text-slate-900 font-semibold">{p.title}</td>
                  <td className="py-2.5 pr-4 capitalize text-slate-500">{p.kind}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{p.serviceGroup || p.category}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {sym}
                    {p.price.toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-4">
                    <span className={p.active ? 'text-emerald-600 font-medium' : 'text-slate-400'}>
                      {p.active ? 'Published' : 'Hidden'}
                    </span>
                  </td>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditing(p)}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--brand-soft)] border border-[var(--brand-border)] text-[var(--brand-text)] hover:bg-[var(--brand-deep)] hover:text-white inline-flex items-center gap-1 font-medium cursor-pointer"
                        title="Edit product"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleActive(p.id, p.active)}
                        className="p-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-200 cursor-pointer"
                        title="Toggle visibility"
                      >
                        {p.active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeProduct(p.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white inline-flex items-center gap-1 font-medium cursor-pointer"
                        title="Cut / delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Cut</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminCategoriesPanel() {
  const { categories, notify } = usePlatform();
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<'product' | 'service'>('product');
  const [sortOrder, setSortOrder] = useState('10');

  const resetCatForm = () => {
    setEditingCat(null);
    setName('');
    setType('product');
    setSortOrder('10');
  };

  const startEditCategory = (c: Category) => {
    setEditingCat(c);
    setName(c.name);
    setType(c.type);
    setSortOrder(String(c.sortOrder));
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim().slice(0, 60);
    if (clean.length < 2) {
      notify('Category name must be at least 2 characters.', 'error');
      return;
    }
    const orderNum = Math.min(1000, Math.max(0, Number(sortOrder || 0)));

    if (editingCat) {
      try {
        await updateDoc(doc(db, 'categories', editingCat.id), {
          name: clean,
          slug: slugify(clean).slice(0, 80),
          type,
          sortOrder: orderNum,
        });
        resetCatForm();
        notify('Category updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `categories/${editingCat.id}`);
      }
      return;
    }

    const catRef = doc(collection(db, 'categories'));
    try {
      await setDoc(catRef, {
        name: clean,
        slug: slugify(clean).slice(0, 80),
        type,
        sortOrder: orderNum,
        active: true,
        createdAt: serverTimestamp(),
      });
      resetCatForm();
      notify('Category created.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `categories/${catRef.id}`);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSaveCategory}
        className={`bg-white border rounded-2xl p-6 space-y-3 shadow-sm ${
          editingCat ? 'border-[var(--brand-primary)]' : 'border-slate-200/80'
        }`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            {editingCat ? `Edit Category: ${editingCat.name}` : 'Create Category'}
          </h2>
          {editingCat && (
            <button
              type="button"
              onClick={resetCatForm}
              className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Category Name</label>
            <input
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Smart Accessories"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'product' | 'service')}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            >
              <option value="product">Product</option>
              <option value="service">Digital Service</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              max={1000}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-16 px-2 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
            <button
              type="submit"
              className="flex-1 py-2.5 px-3 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              {editingCat ? 'Save' : 'Add Category'}
            </button>
          </div>
        </div>
      </form>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">All Categories ({categories.length})</h3>
        {categories.map((c) => (
          <div
            key={c.id}
            className="flex items-center justify-between py-2.5 border-b border-slate-100 text-xs gap-2"
          >
            <div className="min-w-0">
              <span className="text-slate-900 font-semibold">{c.name}</span>
              <span className="text-slate-500 ml-2 capitalize">· {c.type} · order {c.sortOrder}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => startEditCategory(c)}
                className="p-1.5 rounded-lg bg-[var(--brand-soft)] border border-[var(--brand-border)] text-[var(--brand-text)] hover:bg-[var(--brand-deep)] hover:text-white cursor-pointer"
                title={`Edit ${c.name}`}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  void updateDoc(doc(db, 'categories', c.id), { active: !c.active })
                }
                className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 font-medium cursor-pointer"
              >
                {c.active ? 'Active' : 'Disabled'}
              </button>
              <button
                type="button"
                onClick={() => void deleteDoc(doc(db, 'categories', c.id))}
                className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminOrdersPanel() {
  const { allOrders, settings, notify } = usePlatform();
  const sym = settings.currencySymbol || '৳';

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status,
        updatedAt: serverTimestamp(),
      });
      notify(`Order #${orderId.slice(0, 6).toUpperCase()} marked ${status}.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm">
      <h2 className="text-base font-bold text-slate-900">Order Management ({allOrders.length})</h2>
      {allOrders.length === 0 ? (
        <p className="text-sm text-slate-500">No customer orders recorded yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-semibold">Order</th>
                <th className="py-2 pr-4 font-semibold">Customer</th>
                <th className="py-2 pr-4 font-semibold">Items &amp; Target</th>
                <th className="py-2 pr-4 font-semibold">Payment</th>
                <th className="py-2 pr-4 text-right font-semibold">Total</th>
                <th className="py-2 text-right font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {allOrders.map((ord) => (
                <tr key={ord.id} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-mono font-semibold text-slate-900">#{ord.id.slice(0, 8).toUpperCase()}</td>
                  <td className="py-3 pr-4">
                    <div className="text-slate-900 font-semibold">{ord.customerName}</div>
                    <div className="text-slate-500">{ord.customerPhone}</div>
                  </td>
                  <td className="py-3 pr-4 text-slate-600 max-w-xs">
                    <div>{ord.items.map((i) => `${i.title} x${i.quantity}`).join(', ')}</div>
                    {ord.serviceTargetLink && (
                      <div className="text-purple-600 truncate">{ord.serviceTargetLink}</div>
                    )}
                    {ord.shippingAddress && (
                      <div className="text-slate-500 truncate">{ord.shippingAddress}</div>
                    )}
                  </td>
                  <td className="py-3 pr-4 uppercase text-slate-500">
                    {ord.paymentMethod}
                    {ord.paymentTrxId && <div className="font-mono text-[11px] text-slate-700">{ord.paymentTrxId}</div>}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono tabular-nums text-slate-900 font-bold">
                    {sym}
                    {ord.totalAmount.toLocaleString()}
                  </td>
                  <td className="py-3 text-right">
                    <select
                      value={ord.status}
                      onChange={(e) =>
                        void updateOrderStatus(ord.id, e.target.value as Order['status'])
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-[var(--brand-primary)]"
                    >
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
