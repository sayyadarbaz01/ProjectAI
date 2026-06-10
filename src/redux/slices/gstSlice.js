import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { gstAPI } from '@/services/api';

// ─── Thunks ──────────────────────────────────────────────────────────────────
export const fetchGSTFilings = createAsyncThunk('gst/fetchAll', async (params, { rejectWithValue }) => {
  try { return await gstAPI.getAll(params); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to fetch GST filings'); }
});

export const createGSTFiling = createAsyncThunk('gst/create', async (body, { rejectWithValue }) => {
  try { return await gstAPI.create(body); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to create GST filing'); }
});

export const updateGSTFiling = createAsyncThunk('gst/update', async ({ id, data }, { rejectWithValue }) => {
  try { return await gstAPI.update(id, data); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to update GST filing'); }
});

export const deleteGSTFiling = createAsyncThunk('gst/delete', async (id, { rejectWithValue }) => {
  try { await gstAPI.remove(id); return id; }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to delete GST filing'); }
});

// ─── Slice ───────────────────────────────────────────────────────────────────
const gstSlice = createSlice({
  name: 'gst',
  initialState: {
    filings: [], loading: false, error: null,
    selectedGST: null,        // used by GSTPage
    selectedFiling: null,     // used by StatusTrackerPage
    filter: 'all', searchQuery: '',
  },
  reducers: {
    setFilter:        (state, a) => { state.filter = a.payload; },
    setSearchQuery:   (state, a) => { state.searchQuery = a.payload; },
    setSelectedGST:   (state, a) => { state.selectedGST = a.payload; state.selectedFiling = a.payload; },
    setSelectedFiling:(state, a) => { state.selectedFiling = a.payload; state.selectedGST = a.payload; },
    // Optimistic status update
    updateGSTStatus: (state, a) => {
      const f = state.filings.find(f => f._id === a.payload.id || f.id === a.payload.id);
      if (f) f.status = a.payload.status;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchGSTFilings.pending,   (s) => { s.loading = true; s.error = null; })
      .addCase(fetchGSTFilings.fulfilled, (s, a) => { s.loading = false; s.filings = a.payload || []; })
      .addCase(fetchGSTFilings.rejected,  (s, a) => { s.loading = false; s.error = a.payload; })
      .addCase(createGSTFiling.fulfilled, (s, a) => { s.filings.unshift(a.payload); })
      .addCase(updateGSTFiling.fulfilled, (s, a) => {
        const idx = s.filings.findIndex(f => f._id === a.payload._id);
        if (idx >= 0) s.filings[idx] = a.payload;
        if (s.selectedGST?._id === a.payload._id) { s.selectedGST = a.payload; s.selectedFiling = a.payload; }
      })
      .addCase(deleteGSTFiling.fulfilled, (s, a) => {
        s.filings = s.filings.filter(f => f._id !== a.payload);
        if (s.selectedGST?._id === a.payload) { s.selectedGST = null; s.selectedFiling = null; }
      });
  },
});

export const { setFilter, setSearchQuery, setSelectedGST, setSelectedFiling, updateGSTStatus } = gstSlice.actions;

// ─── All aliases pages use ───────────────────────────────────────────────────
export const addGSTFiling    = createGSTFiling;
export const removeGSTFiling = deleteGSTFiling;
export const editGSTFiling   = updateGSTFiling;
// updateFiling bridge — GSTPage calls: updateFiling({ id, changes })
export const updateFiling = ({ id, changes, data }) => updateGSTFiling({ id, data: data || changes });

export default gstSlice.reducer;
