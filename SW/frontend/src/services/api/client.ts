import { ApiClient } from './apiClient';

// Base API URL configured via Expo environment variables (fallback for local USB/reverse-proxy dev)
const baseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

// Shared API client instance imported by domain services (auth, readings, stats, etc.)
export const api = new ApiClient(baseUrl);