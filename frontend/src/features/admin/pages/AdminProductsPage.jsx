import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, Button, EmptyState, ErrorState, Input, Skeleton } from '@/components/ui';
import { RatingStars } from '@/features/products/components/RatingStars';
import { productKeys, useCategories } from '@/features/products/hooks/useProducts';
import { formatCurrency, getErrorMessage } from '@/lib/formatters';
import { adminApi } from '../api/adminApi';

const productFormSchema = z.object({
  name: z.string().trim().min(2, 'Name required').max(160),
  description: z.string().trim().min(10, 'Description must be at least 10 chars').max(4000),
  priceDollars: z.coerce.number().min(0, 'Price must be >= 0'),
  category: z.string().min(1, 'Select a category'),
  sku: z.string().trim().min(2, 'SKU required').max(40),
  stock: z.coerce.number().int().min(0, 'Stock must be >= 0')
});

function ProductModal({ product, categories, onClose, onSaved }) {
  const isEditing = Boolean(product);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState(
    (product?.images || []).map((img) => ({ url: img.url, existing: true }))
  );

  const form = useForm({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: product?.name || '',
      description: product?.description || '',
      priceDollars: product ? (product.price / 100).toFixed(2) : '',
      category: product?.category?._id || product?.category || categories[0]?._id || '',
      sku: product?.sku || '',
      stock: product?.stock ?? 10
    }
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      isEditing
        ? adminApi.updateProduct({ id: product._id, formData: payload })
        : adminApi.createProduct(payload),
    onSuccess: () => {
      toast.success(isEditing ? 'Product updated' : 'Product created');
      onSaved();
      onClose();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to save product'));
    }
  });

  const handleFilesChange = (e) => {
    const incoming = Array.from(e.target.files || []);
    const remainingSlots = Math.max(0, 4 - previews.length);
    const accepted = incoming.slice(0, remainingSlots);

    if (incoming.length > remainingSlots) {
      toast.error('Maximum 4 images per product');
    }

    setSelectedFiles((prev) => [...prev, ...accepted]);
    setPreviews((prev) => [
      ...prev,
      ...accepted.map((file) => ({ url: URL.createObjectURL(file), existing: false, file }))
    ]);
    e.target.value = '';
  };

  const removePreview = (index) => {
    const target = previews[index];
    if (!target.existing && target.file) {
      setSelectedFiles((prev) => prev.filter((f) => f !== target.file));
      URL.revokeObjectURL(target.url);
    }
    setPreviews((prev) => prev.filter((_, idx) => idx !== index));
  };

  const onSubmit = (values) => {
    const fd = new FormData();
    fd.append('name', values.name);
    fd.append('description', values.description);
    fd.append('price', String(Math.round(Number(values.priceDollars) * 100)));
    fd.append('category', values.category);
    fd.append('sku', values.sku.toUpperCase());
    fd.append('stock', String(values.stock));

    if (isEditing) {
      previews
        .filter((p) => p.existing)
        .forEach((p) => fd.append('keepImageUrls[]', p.url));
    }

    selectedFiles.forEach((file) => fd.append('images', file));
    saveMutation.mutate(fd);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit product' : 'Create product'}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <h2 className="text-lg font-semibold text-stone-900">
            {isEditing ? 'Edit product' : 'Add product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <Input label="Name" error={form.formState.errors.name?.message} {...form.register('name')} />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700" htmlFor="prod-desc">
              Description
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              {...form.register('description')}
            />
            {form.formState.errors.description && (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Price (INR ₹)"
              type="number"
              step="0.01"
              min="0"
              error={form.formState.errors.priceDollars?.message}
              {...form.register('priceDollars')}
            />
            <Input
              label="Stock"
              type="number"
              min="0"
              error={form.formState.errors.stock?.message}
              {...form.register('stock')}
            />
            <Input label="SKU" error={form.formState.errors.sku?.message} {...form.register('sku')} />
            <div>
              <label
                className="mb-1.5 block text-sm font-medium text-stone-700"
                htmlFor="prod-cat"
              >
                Category
              </label>
              <select
                id="prod-cat"
                className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm"
                {...form.register('category')}
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-stone-700">
                Images ({previews.length}/4)
              </span>
              {previews.length < 4 && (
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Upload image
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleFilesChange}
                    className="sr-only"
                  />
                </label>
              )}
            </div>
            {previews.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {previews.map((img, idx) => (
                  <div key={img.url} className="relative aspect-square overflow-hidden rounded-lg border border-stone-200">
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePreview(idx)}
                      aria-label="Remove image"
                      className="absolute right-1 top-1 rounded-full bg-stone-900/75 p-0.5 text-white cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saveMutation.isPending}>
              {isEditing ? 'Save changes' : 'Create product'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';
  const categoriesQuery = useCategories();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(urlSearch);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [modalProduct, setModalProduct] = useState(undefined); // undefined=closed, null=create, object=edit
  const [stockDrafts, setStockDrafts] = useState({});

  useEffect(() => {
    setSearch(urlSearch);
    setPage(1);
  }, [urlSearch]);

  const productsQuery = useQuery({
    queryKey: ['admin', 'products', { page, search, lowStockOnly }],
    queryFn: () =>
      adminApi.listProducts({
        page,
        limit: 15,
        search: search || undefined,
        lowStock: lowStockOnly ? 'true' : undefined
      })
  });

  const restockMutation = useMutation({
    mutationFn: adminApi.restockProduct,
    onSuccess: (updated) => {
      setStockDrafts((prev) => {
        const next = { ...prev };
        delete next[updated._id];
        return next;
      });
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      toast.success(`Stock updated to ${updated.stock}`);
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Failed to update stock'))
  });

  const deleteMutation = useMutation({
    mutationFn: adminApi.deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      toast.success('Product soft-deleted');
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Failed to delete product'))
  });

  const products = productsQuery.data?.items || [];
  const meta = productsQuery.data?.meta;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search products..."
            aria-label="Search admin products"
            className="h-9 w-60 rounded-lg border border-stone-300 px-3 text-sm"
          />
          <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => {
                setLowStockOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-stone-300"
            />
            Low stock (&lt; 5)
          </label>
        </div>

        <Button onClick={() => setModalProduct(null)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add product
        </Button>
      </div>

      {productsQuery.isLoading ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : productsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(productsQuery.error, 'Could not load products')}
          onRetry={() => productsQuery.refetch()}
        />
      ) : products.length === 0 ? (
        <EmptyState title="No products found" description="Create a product or adjust your filters." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Inline Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {products.map((product) => {
                  const draftVal = stockDrafts[product._id] ?? String(product.stock);
                  const isDirty = Number(draftVal) !== product.stock;

                  return (
                    <tr key={product._id} className="hover:bg-stone-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {product.images?.[0]?.url && (
                            <img
                              src={product.images[0].url}
                              alt=""
                              width={40}
                              height={40}
                              className="h-10 w-10 rounded-md border border-stone-200 object-cover"
                            />
                          )}
                          <div>
                            <p className="font-medium text-stone-900">{product.name}</p>
                            <p className="text-xs text-stone-500">{product.category?.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-stone-600">{product.sku}</td>
                      <td className="px-4 py-3 font-semibold text-stone-900">
                        {formatCurrency(product.price)}
                      </td>
                      <td className="px-4 py-3">
                        <RatingStars rating={product.avgRating} count={product.reviewCount} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={draftVal}
                            aria-label={`Stock for ${product.name}`}
                            onChange={(e) =>
                              setStockDrafts((prev) => ({
                                ...prev,
                                [product._id]: e.target.value
                              }))
                            }
                            className="h-8 w-20 rounded-md border border-stone-300 px-2 text-sm"
                          />
                          {isDirty ? (
                            <Button
                              size="sm"
                              isLoading={restockMutation.isPending}
                              onClick={() =>
                                restockMutation.mutate({
                                  id: product._id,
                                  stock: Math.max(0, Number.parseInt(draftVal, 10) || 0)
                                })
                              }
                            >
                              Save
                            </Button>
                          ) : product.stock < 5 ? (
                            <Badge variant={product.stock === 0 ? 'danger' : 'warning'}>
                              Low
                            </Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${product.name}`}
                            onClick={() => setModalProduct(product)}
                            className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${product.name}`}
                            onClick={() => {
                              if (window.confirm(`Soft-delete "${product.name}"?`)) {
                                deleteMutation.mutate(product._id);
                              }
                            }}
                            className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3">
              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasPrevPage}
                onClick={() => {
                  setPage((p) => p - 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Previous
              </Button>
              <span className="text-xs text-stone-600">
                Page {meta.page} of {meta.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasNextPage}
                onClick={() => {
                  setPage((p) => p + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}

      {modalProduct !== undefined && (
        <ProductModal
          product={modalProduct}
          categories={categoriesQuery.data || []}
          onClose={() => setModalProduct(undefined)}
          onSaved={() => {
            queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
            queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
            queryClient.invalidateQueries({ queryKey: productKeys.all });
          }}
        />
      )}
    </div>
  );
}
