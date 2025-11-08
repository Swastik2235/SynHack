import type { LoginRequest, LoginResponse, User } from '../../../shared/src';
import { apiService } from './api';

class AuthService {
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    return apiService.post<LoginResponse>('/auth/login', credentials);
  }

  async logout(): Promise<void> {
    try {
      await apiService.post('/auth/logout');
    } catch (error) {
      // Continue with logout even if API call fails
      console.error('Logout API call failed:', error);
    }
  }

  async refreshToken(): Promise<LoginResponse> {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    return apiService.post<LoginResponse>('/auth/refresh', { refreshToken });
  }

  async verifyToken(): Promise<User> {
    return apiService.get<User>('/auth/verify');
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    return apiService.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem('accessToken');
  }

  getToken(): string | null {
    return localStorage.getItem('accessToken');
  }
}

export const authService = new AuthService();