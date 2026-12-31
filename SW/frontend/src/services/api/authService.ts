import { api } from './client'

export interface RegisterRequest {
    email: string
    username: string
    password: string
}

export interface RegisterResponse{
    id: string
}

export interface LoginRequest{
    email: string
    password: string
}

export interface LoginResponse{
    access_token: string
    refresh_token: string
    token_type: string
}

export interface RefreshRequest{
    refresh_token: string
}

export interface RefreshResponse{
    access_token: string
    token_type: string
}

export interface MessageResponse{
    message: string
}

export interface ResetPasswordRequest{
    email: string
    code: string
    new_password: string
}


export class AuthService{
    // Public registration endpoint; does not require an existing Bearer token
    async register(data: RegisterRequest): Promise<RegisterResponse> {
        return api.post('/auth/register', data, { auth: false });
    }

    // Public login endpoint; returns access and refresh JWT tokens
    async login(data: LoginRequest): Promise<LoginResponse> {
        return api.post('/auth/login', data, { auth: false });
    }

    // Public refresh endpoint; exchanges a refresh token for a new access token
    async refresh(data: RefreshRequest): Promise<RefreshResponse> {
        return api.post('/auth/refresh', data, { auth: false});
    }

    // Password recovery, step 1: the backend emails a 6-digit code.
    // It answers the same whether the email is registered or not
    async forgotPassword(email: string): Promise<MessageResponse> {
        return api.post('/auth/forgot-password', { email }, { auth: false });
    }

    // Password recovery, step 2: the code and the new password. Closes every open session
    async resetPassword(data: ResetPasswordRequest): Promise<MessageResponse> {
        return api.post('/auth/reset-password', data, { auth: false });
    }
}

export const authService = new AuthService();