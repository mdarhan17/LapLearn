import axios from 'axios';

export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'laplearn_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY) || '';
export const saveToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY));

const api = axios.create({ baseURL: `${API_URL}/api` });

// Adds the login token to every request.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns every error into a simple Error with a clear message.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    let data = error.response?.data;
    if (data instanceof Blob) data = await data.text().then(JSON.parse).catch(() => ({})); // error of a file download
    const result = new Error(data?.message || (error.response ? 'Something went wrong. Please try again.' : 'The server cannot be reached. Check your connection.'));
    result.status = error.response?.status;
    result.fields = data?.fields;
    // The login is not valid any more: tell AuthContext.
    if (result.status === 401 && getToken()) window.dispatchEvent(new Event('laplearn:logout'));
    throw result;
  }
);

export default api;

// Downloads a private file. A normal link would not send the login token.
export async function download(url, fallbackName = 'file') {
  const response = await api.get(url, { responseType: 'blob' });
  const header = response.headers['content-disposition'] || '';
  const encoded = header.match(/filename\*=UTF-8''([^;]+)/)?.[1];
  const name = encoded ? decodeURIComponent(encoded) : header.match(/filename="?([^";]+)"?/)?.[1] || fallbackName;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(response.data);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

// Photos and thumbnails are public files.
export const imageUrl = (path) => (path ? API_URL + path : '');
