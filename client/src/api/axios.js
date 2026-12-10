import axios from 'axios';

// Create an axios instance with base URL pointing to our backend
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
});

// Request interceptor: runs before every request is sent
api.interceptors.request.use(
  (config) => {
    // Get token from localStorage
    const token = localStorage.getItem('token');
    
    // If token exists, attach it to the Authorization header
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;