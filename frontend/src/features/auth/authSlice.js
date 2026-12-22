import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  accessToken: null,
  user: null,
  isBootstrapped: false,
  isLoggingOut: false
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      state.accessToken = action.payload.accessToken ?? state.accessToken;
      state.user = action.payload.user ?? state.user;
      state.isBootstrapped = true;
      state.isLoggingOut = false;
    },
    setUser(state, action) {
      state.user = action.payload;
    },
    startLogout(state) {
      state.isLoggingOut = true;
    },
    clearCredentials(state) {
      state.accessToken = null;
      state.user = null;
      state.isBootstrapped = true;
    },
    finishLogout(state) {
      state.isLoggingOut = false;
    },
    markBootstrapped(state) {
      state.isBootstrapped = true;
    }
  }
});

export const {
  setCredentials,
  setUser,
  startLogout,
  clearCredentials,
  finishLogout,
  markBootstrapped
} = authSlice.actions;

export const selectAccessToken = (state) => state.auth.accessToken;
export const selectCurrentUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => Boolean(state.auth.user && state.auth.accessToken);
export const selectIsAdmin = (state) => state.auth.user?.role === 'admin';
export const selectIsAuthBootstrapped = (state) => state.auth.isBootstrapped;
export const selectIsLoggingOut = (state) => state.auth.isLoggingOut;

export default authSlice.reducer;
