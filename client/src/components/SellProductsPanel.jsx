import React, { useState, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';

/**
 * Resize and compress a selected image file into a lightweight JPEG data URL.
 */
function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 800;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function SellProductsPanel({
  products = [],
  maxProducts = 0,
  planName = 'Free',
  isLocked = true,
  onUpgradePlan,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  showToast
}) {
  const { t } = useLanguage();
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const isLimitReached = !isLocked && products.length >= maxProducts && !editingId;

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setPrice('');
    setImageUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    setName(product.name || '');
    setPrice(product.price !== undefined && product.price !== null ? String(product.price) : '');
    setImageUrl(product.image_url || '');
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      showToast?.('Please choose an image smaller than 6MB.', 'error');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file);
      setImageUrl(dataUrl);
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || isLocked || isLimitReached) return;
    if (!name.trim()) {
      showToast?.('Please enter a product name.', 'error');
      return;
    }
    if (price === '' || Number.isNaN(Number(price)) || Number(price) < 0) {
      showToast?.('Please enter a valid price in ₹.', 'error');
      return;
    }
    if (!imageUrl.trim()) {
      showToast?.('Please upload a product image or paste an image URL.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        price: Number(price),
        imageUrl: imageUrl.trim()
      };
      if (editingId) {
        await onUpdateProduct(editingId, payload);
      } else {
        await onCreateProduct(payload);
      }
      resetForm();
    } catch (err) {
      showToast?.(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div id="tab-panel-products" className="workspace-page-panel is-active space-y-6" style={{ display: 'block' }}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#292F39]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-white tracking-tight">{t('ws_sell_products')}</h2>
            {isLocked && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
                🔒 Locked
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">{t('ws_sell_products_desc')}</p>
        </div>
        <span className={`inline-flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1.5 rounded-xl border w-max ${
          isLocked
            ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
            : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
        }`}>
          {isLocked ? `${planName} Plan · Locked` : `${products.length} / ${maxProducts} Products (${planName})`}
        </span>
      </div>

      {/* Locked State on Free Plan */}
      {isLocked ? (
        <div className="bg-[#15191F] border border-amber-500/30 rounded-3xl p-6 sm:p-10 shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center mx-auto">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>

          <div className="max-w-lg mx-auto space-y-2">
            <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Sell Products is Locked on the Free Plan
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Upgrade your shop plan to display accessories and spare parts with photos and prices directly to customers tracking their repairs at your shop:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto text-left">
            <div className="bg-[#101318] border border-[#292F39] rounded-2xl p-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">Starter · ₹199/mo</span>
              <div className="text-lg font-black text-white mt-1">Up to 5 Products</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Ideal for small repair counters</p>
            </div>
            <div className="bg-[#101318] border border-indigo-500/40 rounded-2xl p-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Pro · ₹499/mo</span>
              <div className="text-lg font-black text-white mt-1">Up to 25 Products</div>
              <p className="text-[11px] text-slate-400 mt-0.5">20+ accessories &amp; parts catalog</p>
            </div>
            <div className="bg-[#101318] border border-[#292F39] rounded-2xl p-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Business · ₹999/mo</span>
              <div className="text-lg font-black text-white mt-1">Up to 50 Products</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Full storefront across branches</p>
            </div>
          </div>

          {onUpgradePlan && (
            <button
              type="button"
              onClick={onUpgradePlan}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/30 transition cursor-pointer"
            >
              <span>Upgrade Plan to Unlock Sell Products</span>
              <span>→</span>
            </button>
          )}
        </div>
      ) : (
        <>
      {/* Add / Edit Product Form */}
      <form onSubmit={handleSubmit} className="bg-[#15191F] border border-[#292F39] rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white tracking-tight">
            {editingId ? 'Edit Display Product' : 'Add Display Product'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-400 hover:text-white transition cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {isLimitReached && (
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              Maximum of {maxProducts} display products reached on your {planName} plan. Edit or delete an existing product below, or upgrade for more slots.
            </span>
            {onUpgradePlan && (
              <button
                type="button"
                onClick={onUpgradePlan}
                className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-bold text-[11px] border border-amber-500/40 cursor-pointer"
              >
                Upgrade Plan
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Product Name</label>
            <input
              type="text"
              required
              disabled={isLimitReached}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. 25W Fast Charger / Tempered Glass"
              className="w-full bg-[#1B2028] disabled:opacity-50 border border-[#292F39] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Price (₹)</label>
            <input
              type="number"
              min="0"
              step="1"
              required
              disabled={isLimitReached}
              value={price}
              onWheel={(e) => e.currentTarget.blur()}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g. 499"
              className="w-full bg-[#1B2028] disabled:opacity-50 border border-[#292F39] rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-emerald-400 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Product Image</label>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                disabled={isLimitReached}
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={isLimitReached}
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-bold whitespace-nowrap transition disabled:opacity-50 cursor-pointer"
              >
                Upload Photo
              </button>
              <input
                type="text"
                disabled={isLimitReached}
                value={imageUrl.startsWith('data:') ? 'Uploaded image selected' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="or paste image URL"
                className="w-full bg-[#1B2028] disabled:opacity-50 border border-[#292F39] rounded-xl px-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
          {imageUrl ? (
            <div className="flex items-center gap-3">
              <img
                src={imageUrl}
                alt="Preview"
                className="w-14 h-14 rounded-xl object-cover border border-[#292F39] bg-black"
              />
              <div className="text-xs text-slate-400">
                <span className="text-white font-semibold block">{name || 'Product Preview'}</span>
                <span className="font-mono text-emerald-400 font-bold">₹{(Number(price) || 0).toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <span className="text-[11px] text-slate-500">
              Customers only see these products if they have a repair ticket with your shop.
            </span>
          )}

          <button
            type="submit"
            disabled={saving || isLimitReached}
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 transition disabled:opacity-50 cursor-pointer w-full sm:w-auto"
          >
            {saving
              ? 'Saving...'
              : (editingId ? 'Save Product Changes' : '+ Add Display Product')}
          </button>
        </div>
      </form>

      {/* Active Products Grid */}
      {products.length === 0 ? (
        <div className="bg-[#15191F] border border-[#292F39] rounded-3xl p-10 text-center">
          <p className="text-sm font-bold text-white mb-1">No Display Products Added Yet</p>
          <p className="text-xs text-slate-400">
            Add up to {maxProducts} accessories or replacement items above. Only customers with repair tickets in your shop will see them.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {products.map((prod) => (
            <article key={prod.id} className="bg-[#15191F] border border-[#292F39] rounded-3xl overflow-hidden shadow-xl flex flex-col">
              <div className="aspect-[4/3] bg-[#0D1117] relative overflow-hidden">
                <img
                  src={prod.image_url}
                  alt={prod.name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-black/80 backdrop-blur-md text-emerald-400 font-mono font-black text-xs border border-emerald-500/30">
                  ₹{(prod.price || 0).toLocaleString()}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-white truncate">{prod.name}</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">Visible to your ticketed customers</p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#292F39]">
                  <button
                    type="button"
                    onClick={() => startEdit(prod)}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 transition cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProduct(prod.id, prod.name)}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}
