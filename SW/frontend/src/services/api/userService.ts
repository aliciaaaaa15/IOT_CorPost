// Endpoints of the logged-in user (/me)
import { tokenStorage } from '@/services/storage/tokenStorage';
import { api } from './client';

export interface UserData {
  user_id: string;
  email: string;
  username: string;
  premium: boolean;
  consent: boolean;
  device_id: string | null;
}

// PATCH /me: at least one field is required
export type UserUpdate = Partial<Pick<UserData, 'username' | 'premium' | 'consent'>> & {
  password?: string;
  current_password?: string; // required when password is sent
};

// PATCH /me also returns fresh tokens, but only when the password was changed
type UpdateResponse = UserData & {
  access_token?: string | null;
  refresh_token?: string | null;
};

export const userService = {
  getMe: () => api.get<UserData>('/me'), // GET /me

  updateMe: async (changes: UserUpdate): Promise<UserData> => {
    // PATCH /me
    const { access_token, refresh_token, ...profile } = await api.patch<UpdateResponse>(
      '/me',
      changes
    );

    // A password change invalidates the old tokens: replace them to keep the session open
    if (access_token && refresh_token) {
      await tokenStorage.setTokens({ accessToken: access_token, refreshToken: refresh_token });
    }
    return profile;
  },

  // PUT /me/device: the id is the 16 hex chars read from the clip
  linkDevice: (deviceId: string) =>
    api.put<UserData>('/me/device', { device_id: deviceId.trim().toUpperCase() }),

  // DELETE /me/device: also removes the readings of that device
  unlinkDevice: (): Promise<void> => api.delete<void>('/me/device'),

  // DELETE /me: removes the account and everything related
  deleteAccount: (): Promise<void> => api.delete<void>('/me'),

  // DELETE /me/data: removes readings and reports (the account stays)
  deleteData: (): Promise<void> => api.delete<void>('/me/data'),
};
