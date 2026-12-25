// PLACEHOLDER: the user endpoints are NOT connected. Nothing here talks to the backend.
// TODO: replace each function body with the real call (the endpoint is noted on each one),
// keeping the names and return types so the rest of the app does not change.
// The fake data lives in memory: it is lost when the app is closed.

export interface UserData {
  premium: boolean;
  consent: boolean;
}

// Same defaults as a new account
let fakeUser: UserData = { premium: false, consent: false };

export const userService = {
  getMe: async () => fakeUser, // GET /me
  setAiConsent: async (consent: boolean) => {
    fakeUser = { ...fakeUser, consent }; // PATCH /me
    return fakeUser;
  },
};
