import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  accessToken: null,
  user: null,
  isBootstrapped: false
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      state.accessToken = action.payload.accessToken ?? state.accessToken;
      state.user = action.payload.user ?? state.user;
      state.isBootstrapped = true;
    },
    setUser(state, action) {
      state.user = action.payload;
    },
    clearCredentials(state) {
      state.accessToken = null;
      state.user = null;
      state.isBootstrapped = true;
    },
    markBootstrapped(state) {
      state.isBootstrapped = true;
    }
  }
});

export const { setCredentials, setUser, clearCredentials, markBootstrapped } = authSlice.actions;

export const selectAccessToken = (state) => state.auth.accessToken;
export const selectCurrentUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => Boolean(state.auth.user && state.auth.accessToken);
export const selectIsAdmin = (state) => state.auth.user?.role === 'admin';
export const selectIsAuthBootstrapped = (state) => state.auth.isBootstrapped;

export default authSlice.reducer;
