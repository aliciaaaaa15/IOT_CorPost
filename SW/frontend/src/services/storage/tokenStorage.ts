import { getItemAsync, setItemAsync, deleteItemAsync } from 'expo-secure-store';

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

const ACCESS_TOKEN_KEY = 'corpost_access_token';
const REFRESH_TOKEN_KEY = 'corpost_refresh_token';

export class SecureStorage{
    // In-memory cache to avoid hitting SecureStore on every request
    private tokens: SessionTokens | null = null;

    async getTokens(): Promise<SessionTokens | null> {
    if (this.tokens) {
      return this.tokens;
    }

    const accessToken = await getItemAsync(ACCESS_TOKEN_KEY);
    const refreshToken = await getItemAsync(REFRESH_TOKEN_KEY);

    if (!accessToken || !refreshToken) {
      return null;
    }

    this.tokens = { accessToken, refreshToken };
    return this.tokens;
  }

    async setTokens(tokens: SessionTokens): Promise<void> {
        await setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken);
        await setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken);
        this.tokens = tokens;
    }

    async setAccessToken(accessToken: string): Promise<void> {
        await setItemAsync(ACCESS_TOKEN_KEY, accessToken);

        const refreshToken =
        this.tokens?.refreshToken ?? (await getItemAsync(REFRESH_TOKEN_KEY));

        if (refreshToken) {
        this.tokens = { accessToken, refreshToken };
        }
    }

    async clearTokens(): Promise<void>{
        await deleteItemAsync(ACCESS_TOKEN_KEY);
        await deleteItemAsync(REFRESH_TOKEN_KEY);
        this.tokens = null;
    }
}

export const tokenStorage = new SecureStorage();