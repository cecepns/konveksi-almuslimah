import { API_ENDPOINTS } from './endpoints';
import { getRequest } from './request';

export const createAsyncMaterialLoader = ({ for_order, for_catalog } = {}) => {
  let timer = null;

  return (inputValue = '') =>
    new Promise((resolve) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const params = {
            limit: 50,
            search: inputValue.trim(),
          };
          if (for_order !== undefined) params.for_order = for_order;
          if (for_catalog !== undefined) params.for_catalog = for_catalog;

          const res = await getRequest(API_ENDPOINTS.MATERIALS.LIST, params);
          const list = (res.data || []).map((m) => ({
            value: m.name,
            label: m.name,
          }));
          resolve(list);
        } catch {
          resolve([]);
        }
      }, 300);
    });
};

export const createAsyncUniformTypeLoader = () => {
  let timer = null;

  return (inputValue = '') =>
    new Promise((resolve) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const res = await getRequest(API_ENDPOINTS.UNIFORM_TYPES.LIST, {
            limit: 50,
            search: inputValue.trim(),
          });
          const list = (res.data || []).map((u) => ({
            value: u.name,
            label: u.name,
          }));
          resolve(list);
        } catch {
          resolve([]);
        }
      }, 300);
    });
};

export const createAsyncProductCategoryLoader = ({ includeAll = false } = {}) => {
  let timer = null;

  return (inputValue = '') =>
    new Promise((resolve) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const res = await getRequest(API_ENDPOINTS.PRODUCT_CATEGORIES.LIST, {
            limit: 50,
            search: inputValue.trim(),
          });
          const list = (res.data || []).map((c) => ({
            value: c.name,
            label: c.name,
          }));
          if (includeAll && !inputValue.trim()) {
            resolve([{ value: '', label: 'Semua Kategori' }, ...list]);
          } else {
            resolve(list);
          }
        } catch {
          resolve(includeAll ? [{ value: '', label: 'Semua Kategori' }] : []);
        }
      }, 300);
    });
};
