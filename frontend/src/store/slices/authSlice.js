// ============================================
// CertiTrack - Auth Slice (Redux)
// ============================================
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// Thunks
export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login', credentials);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Login failed');
  }
});

export const verifyLoginOtp = createAsyncThunk('auth/verifyLoginOtp', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login/verify-otp', payload);
    localStorage.setItem('accessToken', data.data.accessToken);
    return data.data.user;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'OTP verification failed');
  }
});

export const registerUser = createAsyncThunk('auth/register', async (formData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/register', formData);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Registration failed');
  }
});

export const verifyEmail = createAsyncThunk('auth/verifyEmail', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/verify-email', payload);
    return data.message;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Email verification failed');
  }
});

export const resendEmailVerification = createAsyncThunk('auth/resendEmailVerification', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/resend-email-verification', payload);
    return data.message;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to resend verification code');
  }
});

export const fetchCurrentUser = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/auth/me');
    return data.data.user;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch user');
  }
});

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  await api.post('/auth/logout');
  localStorage.removeItem('accessToken');
});

export const updateProfile = createAsyncThunk('auth/updateProfile', async (updates, { rejectWithValue }) => {
  try {
    const { data } = await api.put('/auth/profile', updates);
    return data.data.user;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Update failed');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
    loginChallengeToken: sessionStorage.getItem('loginChallengeToken'),
    pendingLoginUser: sessionStorage.getItem('pendingLoginUser')
      ? JSON.parse(sessionStorage.getItem('pendingLoginUser'))
      : null,
  },
  reducers: {
    clearError: (state) => { state.error = null; },
    clearLoginChallenge: (state) => {
      state.loginChallengeToken = null;
      state.pendingLoginUser = null;
      sessionStorage.removeItem('loginChallengeToken');
      sessionStorage.removeItem('pendingLoginUser');
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        if (action.payload.requiresOtp) {
          state.pendingLoginUser = action.payload.user;
          state.loginChallengeToken = action.payload.challengeToken;
          sessionStorage.setItem('loginChallengeToken', action.payload.challengeToken);
          sessionStorage.setItem('pendingLoginUser', JSON.stringify(action.payload.user));
        } else {
          state.isAuthenticated = true;
          state.user = action.payload.user;
          state.pendingLoginUser = null;
          state.loginChallengeToken = null;
          localStorage.setItem('accessToken', action.payload.accessToken);
          sessionStorage.removeItem('loginChallengeToken');
          sessionStorage.removeItem('pendingLoginUser');
        }
      })
      .addCase(loginUser.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(verifyLoginOtp.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(verifyLoginOtp.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload;
        state.pendingLoginUser = null;
        state.loginChallengeToken = null;
        sessionStorage.removeItem('loginChallengeToken');
        sessionStorage.removeItem('pendingLoginUser');
      })
      .addCase(verifyLoginOtp.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      // Register
      .addCase(registerUser.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(registerUser.fulfilled, (state) => { state.isLoading = false; })
      .addCase(registerUser.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(verifyEmail.rejected, (state, action) => { state.error = action.payload; })
      // Fetch me
      .addCase(fetchCurrentUser.pending, (state) => { state.isLoading = true; })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => { state.isLoading = false; state.isAuthenticated = true; state.user = action.payload; })
      .addCase(fetchCurrentUser.rejected, (state) => { state.isLoading = false; state.isAuthenticated = false; state.user = null; })
      // Logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.isLoading = false;
        state.loginChallengeToken = null;
        state.pendingLoginUser = null;
        sessionStorage.removeItem('loginChallengeToken');
        sessionStorage.removeItem('pendingLoginUser');
      })
      // Update profile
      .addCase(updateProfile.fulfilled, (state, action) => { state.user = action.payload; });
  },
});

export const { clearError, clearLoginChallenge } = authSlice.actions;
export default authSlice.reducer;
