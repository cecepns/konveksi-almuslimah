export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    PROFILE: '/auth/profile',
  },
  SETTINGS: {
    GET: '/settings',
    UPDATE: '/settings',
  },
  BANNERS: {
    LIST: '/banners',
    CREATE: '/banners',
    UPDATE: (id) => `/banners/${id}`,
    DELETE: (id) => `/banners/${id}`,
  },
  MATERIALS: {
    LIST: '/materials',
    CREATE: '/materials',
    UPDATE: (id) => `/materials/${id}`,
    DELETE: (id) => `/materials/${id}`,
  },
  UNIFORM_TYPES: {
    LIST: '/uniform-types',
    CREATE: '/uniform-types',
    UPDATE: (id) => `/uniform-types/${id}`,
    DELETE: (id) => `/uniform-types/${id}`,
  },
  PRODUCT_CATEGORIES: {
    LIST: '/product-categories',
    CREATE: '/product-categories',
    UPDATE: (id) => `/product-categories/${id}`,
    DELETE: (id) => `/product-categories/${id}`,
  },
  PRODUCTS: {
    LIST: '/products',
    DETAIL: (id) => `/products/${id}`,
    CREATE: '/products',
    UPDATE: (id) => `/products/${id}`,
    DELETE: (id) => `/products/${id}`,
  },
  ORDERS: {
    LIST: '/orders',
    SUMMARY: '/orders/summary',
    DETAIL: (id) => `/orders/${id}`,
    CREATE: '/orders',
    UPDATE: (id) => `/orders/${id}`,
    DELETE: (id) => `/orders/${id}`,
  },
};
