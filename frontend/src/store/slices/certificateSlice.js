// ============================================
// CertiTrack - Certificate Slice (Redux)
// ============================================
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchCertificates = createAsyncThunk('certificates/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/certificates', { params });
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch');
  }
});

export const uploadCertificate = createAsyncThunk('certificates/upload', async (formData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/certificates', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data.certificate;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Upload failed');
  }
});

export const deleteCertificate = createAsyncThunk('certificates/delete', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/certificates/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Delete failed');
  }
});

export const updateCertificateStatus = createAsyncThunk('certificates/updateStatus', async ({ id, status, reviewNote }, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/certificates/${id}/status`, { status, reviewNote });
    return data.data.certificate;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Status update failed');
  }
});

const certificateSlice = createSlice({
  name: 'certificates',
  initialState: {
    items: [],
    pagination: null,
    currentCertificate: null,
    isLoading: false,
    error: null,
  },
  reducers: {
    setCurrentCertificate: (state, action) => { state.currentCertificate = action.payload; },
    clearCertificateError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCertificates.pending, (state) => { state.isLoading = true; })
      .addCase(fetchCertificates.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload.certificates;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchCertificates.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(uploadCertificate.fulfilled, (state, action) => { state.items.unshift(action.payload); })
      .addCase(deleteCertificate.fulfilled, (state, action) => {
        state.items = state.items.filter((c) => c._id !== action.payload);
      })
      .addCase(updateCertificateStatus.fulfilled, (state, action) => {
        const idx = state.items.findIndex((c) => c._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      });
  },
});

export const { setCurrentCertificate, clearCertificateError } = certificateSlice.actions;
export default certificateSlice.reducer;
