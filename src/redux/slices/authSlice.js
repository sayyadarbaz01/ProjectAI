import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { login as loginApi, signup as signupApi, clearAuthStorage, getStoredToken } from '@/services/api';

// ─── Async Thunks ─────────────────────────────────────────────────────────────
export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      return await loginApi(credentials);
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || err.message || 'Login failed. Please try again.'
      );
    }
  }
);

export const signupUser = createAsyncThunk(
  'auth/signup',
  async (data, { rejectWithValue }) => {
    try {
      return await signupApi(data);
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || err.message || 'Sign up failed. Please try again.'
      );
    }
  }
);

// ─── Synchronous rehydration from localStorage ─────────────────────────────────
// Runs instantly at app boot — no async delay
const storedUser  = (() => {
  try { return JSON.parse(localStorage.getItem('taxflow_user') || localStorage.getItem('user')); }
  catch { return null; }
})();
const storedToken = getStoredToken();
const isAuth      = !!(storedUser && storedToken);

// ─── Slice ─────────────────────────────────────────────────────────────────────
const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user:            storedUser  || null,
    token:           storedToken || null,
    isAuthenticated: isAuth,
    loading:         false,
    error:           null,
    signupSuccess:   false,   // flag to trigger "go to login" flow after signup
    otpSent:         false,
  },
  reducers: {
    logout: (state) => {
      state.user            = null;
      state.token           = null;
      state.isAuthenticated = false;
      state.error           = null;
      state.signupSuccess   = false;
      clearAuthStorage();
    },
    clearError:        (state) => { state.error = null; },
    clearSignupFlag:   (state) => { state.signupSuccess = false; },
    setOtpSent:       (state, action) => { state.otpSent = action.payload; },
    setUser: (state, action) => {
      state.user = action.payload;
      localStorage.setItem('taxflow_user', JSON.stringify(action.payload));
      localStorage.setItem('user', JSON.stringify(action.payload));
    },
  },
  extraReducers: (builder) => {
    // ── Login ──
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error   = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading         = false;
        state.error           = null;
        state.user            = action.payload.user;
        state.token           = action.payload.token;
        state.isAuthenticated = true;
        // Token is stored by api.js login() under taxflow_token + token/authToken aliases.
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error   = action.payload;
      });

    // ── Signup ──
    builder
      .addCase(signupUser.pending, (state) => {
        state.loading       = true;
        state.error         = null;
        state.signupSuccess = false;
      })
      .addCase(signupUser.fulfilled, (state) => {
        // Do NOT set isAuthenticated — user must login after signup
        state.loading       = false;
        state.error         = null;
        state.signupSuccess = true;
      })
      .addCase(signupUser.rejected, (state, action) => {
        state.loading       = false;
        state.error         = action.payload;
        state.signupSuccess = false;
      });
  },
});

export const { logout, clearError, clearSignupFlag, setUser, setOtpSent } = authSlice.actions;
export default authSlice.reducer;
