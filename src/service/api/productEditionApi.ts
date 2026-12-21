import { baseApi } from '../baseApi';
import { loadResultPages } from './loadResultPages';

export interface EditionProduct {
  id: number;
  Product_Name: string | null;
  Product_Code: string | null;
  Description: string | null;
  Is_Active: boolean;
  Category_id?: number | null;
  Category?: string | null;
}

export interface EditionProductCategory {
  id: number;
  Category_Name: string | null;
  Category_Code: string | null;
}

export interface ProductEdition {
  id: number;
  Product_Id: number;
  Category_id?: number | null;
  Category_Name?: string | null;
  product_name?: string | null;
  Edition_Id: string;
  Is_Deleted: boolean;
  Edition_Name: string | null;
  Edition_Code: string | null;
  Description: string | null;
  Is_Active: boolean;
}

export interface ProductModule {
  id: number;
  Product_Id: number;
  Product_Edition_id: number[];
  feature_count: number;
  edition_count: number;
  Module_name: string | null;
  Module_Code: string | null;
  Module_Type: string | null;
  Description: string | null;
  Is_active: boolean;
  Status: string | null;
}

export interface ProductFeature {
  id: number;
  Module_Id: number | null;
  Product_Id: number;
  Edition_Ids: number[];
  Feature_Name: string | null;
  Feature_Code: string | null;
  Description: string | null;
  Is_Active: boolean;
}

type EditionInput = Pick<ProductEdition, 'Product_Id' | 'Edition_Name' | 'Edition_Code' | 'Description' | 'Is_Active'>;
type EditionFilter = { Product_Id?: number; Edition_Name?: string; Edition_Code?: string; Is_Active?: boolean };
type EditionPage = { count: number; results: ProductEdition[] };
type EditionWrite = EditionInput & { id?: number };

function editionTag(id: number | 'ALL' = 'ALL') {
  return [{ type: 'ProductEditions' as const, id }];
}

function toNumericId(value: unknown): number {
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return Number((value as { id?: unknown }).id);
  }
  return Number(value);
}

type ModuleInput = Pick<ProductModule, 'Module_name' | 'Module_Type' | 'Description' | 'Status'>;
type FeatureScope = { Product_Id: number; Module_Id?: number };
type FeatureFields = Pick<ProductFeature, 'Feature_Name' | 'Description' | 'Is_Active'> & { Edition_Ids?: number[] };
type FeatureInput = FeatureScope & FeatureFields;
const editionList = 'superadmin/ProductEditionListwithPagination/';
const editionCrud = 'superadmin/ProductEditionCRUD/';
const moduleCrud = 'superadmin/ModuleMasterCRUD/';
const featureCrud = 'superadmin/ProductFeatureCRUD/';
const extraOptions = { skipHostFallback: true };
const tags = ['ProductMasters'] as const;

export const productEditionApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getEditionProducts: builder.query<EditionProduct[], void>({
      query: () => 'superadmin/ProductMasterdropdownlist/',
      providesTags: tags,
      extraOptions,
    }),
    getEditionProductCategories: builder.query<EditionProductCategory[], void>({
      query: () => 'superadmin/ProductCategorylistwithoutpaginaton/',
      providesTags: ['ProductCategories'],
      extraOptions,
    }),
    getEditionProduct: builder.query<EditionProduct, string>({
      query: id => ({ url: 'superadmin/ProductMasterCRUD/', params: { id } }),
      providesTags: tags,
      extraOptions,
    }),
    createEditionProduct: builder.mutation<EditionProduct, Pick<EditionProduct, 'Product_Name' | 'Product_Code' | 'Description' | 'Category_id'>>({
      query: body => ({ url: 'superadmin/ProductMasterCRUD/', method: 'POST', body }),
      invalidatesTags: (_, error) => error ? [] : tags,
      extraOptions,
    }),
    getProductEditions: builder.query<ProductEdition[], number>({
      queryFn: (Product_Id, { signal }, __, baseQuery) => loadResultPages<ProductEdition>(
        page => baseQuery({ url: editionList, params: { Product_Id, page, page_size: 50 } }), signal,
      ),
      providesTags: (_, __, id) => editionTag(id),
      extraOptions,
    }),
    getProductEditionPage: builder.query<EditionPage, EditionFilter & { page: number; page_size: number }>({
      query: params => ({ url: editionList, params }),
      providesTags: (_, __, { Product_Id }) => editionTag(Product_Id),
      extraOptions,
    }),
    getProductEdition: builder.query<ProductEdition, { id: number; Product_Id: number }>({
      query: params => ({ url: editionCrud, params }),
      providesTags: (_, __, { Product_Id }) => editionTag(Product_Id),
      extraOptions,
    }),
    getProductModules: builder.query<ProductModule[], number | null>({
      query: Product_Id => ({
        url: 'superadmin/ModuleMasterlistwithoutpaginaton/',
        params: Product_Id == null ? undefined : { Product_Id: toNumericId(Product_Id) },
      }),
      providesTags: tags,
      extraOptions,
    }),
    getProductFeatures: builder.query<ProductFeature[], FeatureScope>({
      query: params => ({
        url: 'superadmin/ProductFeaturelistwithoutpaginaton/',
        params: {
          ...params,
          Product_Id: toNumericId(params.Product_Id),
        },
      }),
      providesTags: tags,
      extraOptions,
    }),
    saveProductEdition: builder.mutation<ProductEdition, EditionWrite>({
      query: body => ({
        url: editionCrud,
        method: body.id ? 'PATCH' : 'POST',
        body,
      }),
      invalidatesTags: (_, error, body) => error ? [] : [...editionTag(body.Product_Id), ...editionTag()],
      extraOptions,
    }),
    deleteProductEdition: builder.mutation<ProductEdition, Pick<ProductEdition, 'id' | 'Product_Id'>>({
      // DELETE passes only Is_Deleted to the serializer, which can reset Product_Id.
      query: body => ({ url: editionCrud, method: 'PATCH', body: { ...body, Is_Deleted: true } }),
      invalidatesTags: (_, error, body) => error ? [] : [...editionTag(body.Product_Id), ...editionTag()],
      extraOptions,
    }),
    saveProductModule: builder.mutation<ProductModule, ModuleInput & { Product_Id: number; id?: number; features?: FeatureFields[]; feature_editions?: Record<number, number[]> }>({
      query: body => ({ url: moduleCrud, method: body.id ? 'PATCH' : 'POST', body }),
      invalidatesTags: (_, error) => error ? [] : tags,
      extraOptions,
    }),
    deleteProductModule: builder.mutation<ProductModule, { id: number; Product_Id: number }>({
      query: params => ({ url: moduleCrud, method: 'DELETE', params }),
      invalidatesTags: (_, error) => error ? [] : tags,
      extraOptions,
    }),
    saveProductFeature: builder.mutation<ProductFeature, FeatureInput & { id?: number }>({
      query: body => ({ url: featureCrud, method: body.id ? 'PATCH' : 'POST', body }),
      invalidatesTags: (_, error) => error ? [] : tags,
      extraOptions,
    }),
    deleteProductFeature: builder.mutation<ProductFeature, FeatureScope & { id: number }>({
      query: params => ({ url: featureCrud, method: 'DELETE', params }),
      invalidatesTags: (_, error) => error ? [] : tags,
      extraOptions,
    }),
  }),
});

export const {
  useGetEditionProductsQuery, useGetEditionProductCategoriesQuery, useGetEditionProductQuery, useCreateEditionProductMutation, useGetProductEditionsQuery,
  useGetProductModulesQuery, useGetProductFeaturesQuery,
  useGetProductEditionPageQuery, useLazyGetProductEditionQuery, useSaveProductEditionMutation, useDeleteProductEditionMutation,
  useSaveProductModuleMutation, useDeleteProductModuleMutation,
  useSaveProductFeatureMutation, useDeleteProductFeatureMutation,
} = productEditionApi;
