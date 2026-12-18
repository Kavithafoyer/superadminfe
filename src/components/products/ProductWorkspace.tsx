'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { skipToken } from '@reduxjs/toolkit/query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ChevronDown, GraduationCap, HelpCircle, Plus, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useGetEditionProductCategoriesQuery, useGetEditionProductQuery, useGetEditionProductsQuery, useGetProductEditionsQuery, type EditionProduct, type EditionProductCategory } from '@/service/api/productEditionApi';
import { useCreateProductMasterMutation, useGetProductLifecycleStageLookupQuery, useGetProductStatusLookupQuery } from '@/service/api/superAdminService';
import { Field, apiError } from '../addons/PricingWorkspace';
import { INITIAL_PRODUCTS } from './productData';
import { IsometricBoxIcon } from './ProductIcons';

export function productHref(path: string, id: string | number) {
  return path + '?product=' + encodeURIComponent(id);
}

function normalize(value: string | null | undefined) {
  return value?.trim().toLowerCase();
}

function resolveProduct(products: EditionProduct[], requested: string | null) {
  if (!requested) return products[0];
  const key = normalize(requested);
  const legacy = INITIAL_PRODUCTS.find(item => normalize(item.id) === key);
  const codes = [key, normalize(legacy?.product_code)];
  const names = [key, normalize(legacy?.product_name)];
  const identity = products.find(item => String(item.id) === requested);
  if (identity) return identity;
  const codeMatches = products.filter(item => item.Product_Code && codes.includes(normalize(item.Product_Code)));
  if (codeMatches.length === 1) return codeMatches[0];
  const nameMatches = products.filter(item => item.Product_Name && names.includes(normalize(item.Product_Name)));
  if (nameMatches.length === 1) return nameMatches[0];
}

function inCategory(product: EditionProduct, category: EditionProductCategory) {
  if (product.Category_id != null) return product.Category_id === category.id;
  const legacy = normalize(product.Category);
  return !!legacy && [normalize(category.Category_Name), normalize(category.Category_Code)].includes(legacy);
}

export const productPrimary = 'bg-[#6222cc] text-white hover:bg-[#521cb0]';
export const productField = 'h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm';

const defaultHeading = {
  title: 'Product Master',
  description: 'Create and manage all Pegatto products, editions, versions and lifecycle',
};

export function ProductHeader({ addProduct, heading = defaultHeading, showAddProduct = true, children }: {
  addProduct?: () => void;
  heading?: typeof defaultHeading;
  showAddProduct?: boolean;
  children?: ReactNode;
}) {
  return <header className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-100 pb-3">
    <div className="flex items-center gap-3">
      <IsometricBoxIcon className="size-9 shrink-0 text-violet-700" />
      <div><h1 className="text-2xl font-bold tracking-tight">{heading.title}</h1><p className="text-sm text-muted-foreground">{heading.description}</p></div>
    </div>
    <div className="flex flex-wrap gap-2">
      {showAddProduct && addProduct && <Button className={productPrimary} onClick={addProduct}><Plus />Add Product</Button>}
      {children}
    </div>
  </header>;
}

export function ProductStatus({ active }: { active: boolean }) {
  return <span className={active ? 'rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-900' : 'rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700'}>{active ? 'Active' : 'Inactive'}</span>;
}

export function ProductSummary({ product, picker }: { product: EditionProduct; picker: ReactNode }) {
  return <div className="space-y-3">
    <Link href="/products/master" className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700"><ArrowLeft className="size-4" />Back to Product List</Link>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex min-w-0 items-start gap-3">
        <GraduationCap className="size-8 shrink-0 text-violet-700" />
        <div>
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-bold">{product.Product_Name || product.Product_Code}</h2><ProductStatus active={product.Is_Active} /></div>
          {product.Description && <p className="text-xs text-muted-foreground">{product.Description}</p>}
        </div>
      </div>
      {picker}
    </div>
  </div>;
}

export function ProductTabs({ product, active }: { product?: EditionProduct; active: 'editions' | 'features' }) {
  const editions = useGetProductEditionsQuery(product?.id ?? skipToken);
  const destinations = [
    { label: 'Product Details', path: '/products/master', key: 'details', id: product?.Product_Code || product?.Product_Name || product?.id },
    { label: editions.currentData ? 'Editions (' + editions.currentData.length + ')' : 'Editions', path: '/products/editions', key: 'editions', id: product?.id },
    { label: 'Features & Modules', path: '/products/features-modules', key: 'features', id: product?.id },
    { label: 'Plans & Pricing', path: '/products/plans-pricing', key: 'plans', id: product?.Product_Code || product?.id },
  ];

  return <nav aria-label="Product sections" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
    {destinations.map(({ label, path, key, id }) => <Link key={key} href={id === undefined ? path : productHref(path, id)} aria-current={key === active ? 'page' : undefined}
      className={'rounded-t-md border px-2 py-2.5 text-center text-xs font-semibold ' + (key === active ? 'border-transparent ' + productPrimary : 'border-indigo-100 bg-indigo-50/70 text-indigo-950 hover:bg-indigo-100')}>{label}</Link>)}
  </nav>;
}

export interface ProductWorkspaceSelection {
  product: EditionProduct;
  addProduct: () => void;
  closeAddProduct: () => void;
  isAddingProduct: boolean;
  addProductCard: ReactNode;
  picker: ReactNode;
  createPicker?: ReactNode;
}

export function ProductWorkspace({ heading = defaultHeading, productScopedParams, showCategory = false, children }: {
  showCategory?: boolean;
  productScopedParams?: readonly string[];
  heading?: typeof defaultHeading;
  children: (selection: ProductWorkspaceSelection) => ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const requested = search.get('product');
  const catalog = useGetEditionProductsQuery();
  const categories = useGetEditionProductCategoriesQuery(undefined, { skip: !showCategory });
  const [categoryId, setCategoryId] = useState('');
  const category = categories.currentData?.find(item => String(item.id) === categoryId);
  const products = (catalog.currentData ?? []).filter(item => !category || inCategory(item, category));
  const listedProduct = resolveProduct(products, requested);
  const detail = useGetEditionProductQuery(!listedProduct && requested && /^[1-9]\d*$/.test(requested) ? requested : skipToken);
  const matchingDetail = detail.currentData && (!category || inCategory(detail.currentData, category)) ? detail.currentData : undefined;
  const product = listedProduct ?? matchingDetail;
  const options = product && !listedProduct ? [product, ...products] : products;
  const loading = catalog.isLoading || catalog.isFetching || detail.isFetching;
  const [dialog, setDialog] = useState<'create' | 'help' | null>(null);
  const [createProductApi, creatingProduct] = useCreateProductMasterMutation();
  const { data: statusLookupData } = useGetProductStatusLookupQuery();
  const { data: lifecycleStages = ['General Availability', 'Early Access', 'Beta', 'Deprecated'] } =
    useGetProductLifecycleStageLookupQuery();
  const [error, setError] = useState('');
  const [newProductForm, setNewProductForm] = useState({
    product_name: '',
    product_code: '',
    category: 'Education',
    status: 'Active',
    short_description: '',
    description: '',
    current_version: 'v1.0.0',
    release_date: '',
    lifecycle_stage: 'General Availability',
  });

  function destination(id?: string | number, createMode = false) {
    const params = new URLSearchParams(search.toString());
    if (id == null) params.delete('product');
    else params.set('product', String(id));
    for (const key of productScopedParams ?? []) {
      if (key !== 'mode' || params.get('mode') !== 'create') params.delete(key);
    }
    if (createMode) {
      params.delete('tab');
      params.set('mode', 'create');
    }
    return params.size ? pathname + '?' + params.toString() : pathname;
  }

  function changeCategory(id: string, createMode = false) {
    setCategoryId(id);
    const nextCategory = categories.currentData?.find(item => String(item.id) === id);
    if (product && (!nextCategory || inCategory(product, nextCategory))) return;
    const nextProduct = catalog.currentData?.find(item => !nextCategory || inCategory(item, nextCategory));
    router.push(destination(nextProduct?.id, createMode), { scroll: false });
  }

  useEffect(() => {
    if (product && requested !== String(product.id)) {
      const params = new URLSearchParams(search.toString());
      params.set('product', String(product.id));
      router.replace(pathname + '?' + params.toString(), { scroll: false });
    }
  }, [pathname, product, requested, router, search]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creatingProduct.isLoading) return;
    const name = newProductForm.product_name.trim();
    const code = newProductForm.product_code.trim().toUpperCase();
    if (!name || !code) {
      setError('Please enter product name and code.');
      return;
    }
    if (!newProductForm.short_description.trim()) {
      setError('Please enter a short description.');
      return;
    }
    const matchedCat = categories.currentData?.find(
      c => (c.Category_Name || c.Category_Code) === newProductForm.category
    );
    const payload = {
      Product_Name: name,
      Product_Code: code,
      Category: newProductForm.category || 'Education',
      ...(matchedCat?.id ? { Category_id: matchedCat.id } : category?.id ? { Category_id: category.id } : {}),
      Status: newProductForm.status || 'Active',
      Is_Active: newProductForm.status !== 'Inactive',
      Description: newProductForm.short_description.trim(),
      Detailed_Description: newProductForm.description.trim(),
      Current_version: newProductForm.current_version.trim() || 'v1.0.0',
      Release_Date: newProductForm.release_date || null,
      Lifecycle_stage: newProductForm.lifecycle_stage || 'General Availability',
      Product_Logo: '',
      Product_Icon: '',
    };
    setError('');
    try {
      const saved = await createProductApi(payload).unwrap();
      toast.success(`Product "${name}" created successfully!`);
      setDialog(null);
      await catalog.refetch();
      if (saved?.id) {
        router.push(destination(saved.id), { scroll: false });
      }
    } catch (failure) {
      setError(apiError(failure));
    }
  }

  function addProduct() {
    router.push('/products/master?mode=add');
  }

  function renderPicker(createMode = false) {
    const productPicker = (showCategory || !!options.length) && <select aria-label="Switch product"
      className={productField + (showCategory ? '' : product ? ' w-auto max-w-full' : ' mt-2 max-w-xs')}
      value={product?.id ?? ''} disabled={!options.length}
      onChange={event => router.push(destination(event.target.value, createMode), { scroll: false })}>
      <option value="" disabled>{category && !options.length && !loading && !catalog.isError ? 'No products in this category' : 'Select product'}</option>
      {options.map(item => <option key={item.id} value={item.id}>{item.Product_Name || item.Product_Code || `Product ${item.id}`}{item.Product_Name && item.Product_Code ? ` (${item.Product_Code})` : ''}</option>)}
    </select>;

    return showCategory ? <div className={createMode ? 'grid min-w-0 gap-3 sm:grid-cols-2' : 'grid w-full gap-2 sm:grid-cols-2'}>
      <Field label="Product Category">
        <select className={productField} value={categoryId} onChange={event => changeCategory(event.target.value, createMode)}
          disabled={categories.isLoading || categories.isError}>
          <option value="">{categories.isLoading ? 'Loading categories...' : 'All categories'}</option>
          {categories.currentData?.map(item => <option key={item.id} value={item.id}>
            {item.Category_Name || item.Category_Code || `Category ${item.id}`}
          </option>)}
        </select>
      </Field>
      <Field label="Product">{productPicker}</Field>
      {categories.isError && <p role="alert" className="text-xs text-destructive">Could not load product categories. <button type="button" className="underline" onClick={() => void categories.refetch()}>Retry</button></p>}
    </div> : productPicker;
  }

  const picker = renderPicker();
  const isAddingProduct = dialog === 'create';
  const closeAddProduct = () => {
    if (!creatingProduct.isLoading) setDialog(null);
  };

  const statusOptions = Array.isArray(statusLookupData) && statusLookupData.length > 0
    ? statusLookupData.map((s: { Status_Name?: string; name?: string; label?: string }) => {
        const val = s.Status_Name || s.name || s.label || 'Active';
        return { label: val, value: val };
      })
    : [
        { label: 'Active', value: 'Active' },
        { label: 'Inactive', value: 'Inactive' },
        { label: 'Beta', value: 'Beta' },
      ];

  const categoryOptions = categories.currentData && categories.currentData.length > 0
    ? categories.currentData.map(c => c.Category_Name || c.Category_Code || `Category ${c.id}`)
    : ['Education', 'IT / Services', 'HRMS', 'Retail', 'Real Estate', 'CRM (Generic)', 'Platform'];

  const addProductCard = (
    <section className="min-w-0 rounded-xl border border-indigo-100 bg-card p-4 space-y-4">
      <header className="flex items-center justify-between gap-2 border-b border-indigo-100 pb-3">
        <div className="flex items-center gap-2.5">
          <GraduationCap className="size-7 text-violet-700" />
          <h2 className="text-lg font-bold">New Product</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">Draft</span>
        </div>
        <Button type="button" variant="ghost" size="icon-sm" disabled={creatingProduct.isLoading} aria-label="Close add product" onClick={closeAddProduct}>
          <X />
        </Button>
      </header>
      <form onSubmit={submit} className="space-y-3 text-xs">
        <fieldset disabled={creatingProduct.isLoading} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Product Name <span className="text-red-500">*</span></label>
              <Input
                value={newProductForm.product_name}
                onChange={(e) => setNewProductForm({ ...newProductForm, product_name: e.target.value })}
                placeholder="e.g. Pegatto Education"
                className="h-8.5 text-xs bg-white border-slate-200 rounded-lg font-medium"
                required
                maxLength={250}
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Product Code <span className="text-red-500">*</span></label>
              <Input
                value={newProductForm.product_code}
                onChange={(e) => setNewProductForm({ ...newProductForm, product_code: e.target.value.toUpperCase() })}
                placeholder="e.g. PEG-EDU"
                className="h-8.5 font-mono text-xs bg-white border-slate-200 rounded-lg uppercase font-semibold"
                required
                maxLength={100}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Category <span className="text-red-500">*</span></label>
              <div className="relative">
                <select
                  value={newProductForm.category}
                  onChange={(e) => setNewProductForm({ ...newProductForm, category: e.target.value })}
                  className="w-full h-8.5 appearance-none px-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 outline-none focus:ring-1 focus:ring-[#6222cc] cursor-pointer"
                >
                  {categoryOptions.map(name => <option key={name} value={name}>{name}</option>)}
                </select>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Status</label>
              <div className="relative">
                <select
                  value={newProductForm.status}
                  onChange={(e) => setNewProductForm({ ...newProductForm, status: e.target.value })}
                  className="w-full h-8.5 appearance-none pl-7 pr-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 outline-none focus:ring-1 focus:ring-[#6222cc] cursor-pointer"
                >
                  {statusOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-emerald-500" />
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Short Description <span className="text-red-500">*</span></label>
            <Input
              value={newProductForm.short_description}
              onChange={(e) => setNewProductForm({ ...newProductForm, short_description: e.target.value })}
              placeholder="Short summary of product purpose..."
              className="h-8.5 text-xs bg-white border-slate-200 rounded-lg"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Detailed Description</label>
            <Textarea
              rows={2}
              value={newProductForm.description}
              onChange={(e) => setNewProductForm({ ...newProductForm, description: e.target.value })}
              placeholder="Comprehensive description of product features and workflows..."
              className="text-xs bg-white border-slate-200 rounded-lg resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Current Version</label>
              <Input
                value={newProductForm.current_version}
                onChange={(e) => setNewProductForm({ ...newProductForm, current_version: e.target.value })}
                className="h-8.5 font-mono text-xs bg-white border-slate-200 rounded-lg font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Release Date</label>
              <Input
                type="date"
                value={newProductForm.release_date}
                onChange={(e) => setNewProductForm({ ...newProductForm, release_date: e.target.value })}
                className="h-8.5 px-2.5 text-xs bg-white border-slate-200 rounded-lg cursor-pointer"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Lifecycle Stage</label>
              <div className="relative">
                <select
                  value={newProductForm.lifecycle_stage || lifecycleStages[0] || 'General Availability'}
                  onChange={(e) => setNewProductForm({ ...newProductForm, lifecycle_stage: e.target.value })}
                  className="w-full h-8.5 appearance-none px-2.5 text-xs bg-white border-slate-200 border rounded-lg text-slate-800 outline-none focus:ring-1 focus:ring-[#6222cc] cursor-pointer"
                >
                  {Array.from(
                    new Set([
                      ...lifecycleStages,
                      ...(newProductForm.lifecycle_stage ? [newProductForm.lifecycle_stage] : []),
                    ]),
                  ).map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <div className="flex items-center gap-2 pt-2">
            <Button type="submit" className={productPrimary}>{creatingProduct.isLoading ? 'Creating…' : 'Save Product'}</Button>
            <Button type="button" variant="outline" onClick={closeAddProduct} disabled={creatingProduct.isLoading}>Cancel</Button>
          </div>
        </fieldset>
      </form>
    </section>
  );

  return <section className="space-y-3 text-foreground" aria-busy={!product && loading}>
    {product ? children({ product, addProduct, closeAddProduct, isAddingProduct, addProductCard, picker, createPicker: showCategory ? renderPicker(true) : undefined }) : <>
      <ProductHeader addProduct={addProduct} heading={heading}>
        <Button variant="outline" className="border-indigo-200 bg-indigo-50 text-indigo-950" disabled><Upload />Import / Export</Button>
        <Button variant="outline" className="border-indigo-200 bg-indigo-50 text-indigo-950" onClick={() => setDialog('help')}><HelpCircle />Help</Button>
      </ProductHeader>
      <div className={'grid gap-3 ' + (isAddingProduct ? 'lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]' : '')}>
        {(showCategory || loading || catalog.isError || detail.isError || catalog.currentData) && (
          <div className="rounded-xl border border-indigo-100 bg-card p-4 text-sm">
            {loading ? <p role="status">Loading products...</p> :
              catalog.isError ? <p role="alert" className="text-destructive">Could not load products. <button className="underline" onClick={() => {
                void catalog.refetch();
                if (detail.isError) void detail.refetch();
              }}>Retry</button></p> :
              <p role="status">{category ? (options.length ? 'Select a product to manage its modules and features.' : 'No products are available in this category.') : products.length ? 'The requested product was not found.' : 'No products are available.'}</p>}
            {picker}
            {category && !options.length && !loading && !catalog.isError && (
              <Button type="button" variant="outline" className="mt-3" onClick={() => changeCategory('')}>Show all categories</Button>
            )}
          </div>
        )}
        {isAddingProduct && addProductCard}
      </div>
    </>}
    <Dialog open={dialog === 'help'} onOpenChange={open => { if (!open) setDialog(null); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{heading.title}</DialogTitle>
          <DialogDescription>Select an existing product or use Add Product to create one before managing editions, modules, or features.</DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  </section>;
}
