import axiosInstance from './axiosInstance';

// Phase 2: Wire to inspected AuthController endpoints and DTOs
export const authApi = {
  login: (credentials) => axiosInstance.post('/api/auth/login', credentials),
  register: (data) => axiosInstance.post('/api/auth/register', data),
};
