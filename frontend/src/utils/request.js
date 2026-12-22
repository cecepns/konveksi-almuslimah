import { api } from './api';

export const extractErrorMessage = (error, fallback = 'Terjadi kesalahan pada server.') => {
  return error?.response?.data?.message || error?.message || fallback;
};

export const getRequest = async (url, params = {}) => {
  const response = await api.get(url, { params });
  return response.data;
};

export const postRequest = async (url, data = {}, config = {}) => {
  const response = await api.post(url, data, config);
  return response.data;
};

export const putRequest = async (url, data = {}, config = {}) => {
  const response = await api.put(url, data, config);
  return response.data;
};

export const deleteRequest = async (url) => {
  const response = await api.delete(url);
  return response.data;
};

export const uploadRequest = async (url, formData, method = 'post') => {
  const response = await api({
    method,
    url,
    data: formData,
    timeout: 120000,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};
