// PLACEHOLDER: the user endpoints are NOT connected. Nothing here talks to the backend.
// TODO: replace each function body with the real call (the endpoint is noted on each one),
// keeping the names and return types so the rest of the app does not change.
// The fake data lives in memory: it is lost when the app is closed or the user logs out.

export interface UserData {
  user_id: string;
  email: string;
  username: string;
  premium: boolean;
  consent: boolean;
  device_id: string | null;
}

export type UserUpdate = Partial<Pick<UserData, 'username' | 'premium' | 'consent'>>;

// Same defaults as a new account
const NEW_USER: UserData = {
  user_id: 'placeholder',
  email: 'user@example.com',
  username: 'User',
  premium: false,
  consent: false,
  device_id: null,
};

let fakeUser = { ...NEW_USER };

const update = async (changes: Partial<UserData>) => {
  fakeUser = { ...fakeUser, ...changes };
  return fakeUser;
};

// Deleting must not look successful while nothing is really deleted
const notConnected = async (): Promise<void> => {
  throw new Error('This action is not connected to the server yet.');
};

export const userService = {
  getMe: async () => fakeUser, // GET /me
  updateMe: (changes: UserUpdate) => update(changes), // PATCH /me
  linkDevice: (deviceId: string) => update({ device_id: deviceId }), // PUT /me/device
  unlinkDevice: async (): Promise<void> => {
    await update({ device_id: null }); // DELETE /me/device
  },
  deleteAccount: notConnected, // DELETE /me
  deleteData: notConnected, // DELETE /me/data
  reset: () => {
    fakeUser = { ...NEW_USER }; // placeholder only: remove with the fake data
  },
};
