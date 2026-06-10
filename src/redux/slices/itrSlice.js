import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { itrAPI } from '@/services/api';

// ─── Thunks ──────────────────────────────────────────────────────────────────
export const fetchITRFilings = createAsyncThunk('itr/fetchAll', async (params, { rejectWithValue }) => {
  try { return await itrAPI.getAll(params); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to fetch ITR filings'); }
});

export const createITRFiling = createAsyncThunk('itr/create', async (body, { rejectWithValue }) => {
  try { return await itrAPI.create(body); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to create ITR filing'); }
});

export const updateITRFiling = createAsyncThunk('itr/update', async ({ id, data }, { rejectWithValue }) => {
  try { return await itrAPI.update(id, data); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to update ITR filing'); }
});

export const deleteITRFiling = createAsyncThunk('itr/delete', async (id, { rejectWithValue }) => {
  try { await itrAPI.remove(id); return id; }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to delete ITR filing'); }
});

// ─── Slice ───────────────────────────────────────────────────────────────────
const itrSlice = createSlice({
  name: 'itr',
  initialState: {
    filings: [], loading: false, error: null,
    selected: null,           // used by ITRPage
    selectedFiling: null,     // used by StatusTrackerPage
    filter: 'all', searchQuery: '',
  },
  reducers: {
    setFilter:        (state, a) => { state.filter = a.payload; },
    setSearchQuery:   (state, a) => { state.searchQuery = a.payload; },
    // Both names point to same field so either page works
    setSelected:      (state, a) => { state.selected = a.payload; state.selectedFiling = a.payload; },
    setSelectedFiling:(state, a) => { state.selectedFiling = a.payload; state.selected = a.payload; },
    // Inline status update (optimistic)
    updateStatus: (state, a) => {
      const f = state.filings.find(f => f._id === a.payload.id || f.id === a.payload.id);
      if (f) f.status = a.payload.status;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchITRFilings.pending,   (s) => { s.loading = true; s.error = null; })
      .addCase(fetchITRFilings.fulfilled, (s, a) => { s.loading = false; s.filings = a.payload || []; })
      .addCase(fetchITRFilings.rejected,  (s, a) => { s.loading = false; s.error = a.payload; })
      .addCase(createITRFiling.fulfilled, (s, a) => { s.filings.unshift(a.payload); })
      .addCase(updateITRFiling.fulfilled, (s, a) => {
        const idx = s.filings.findIndex(f => f._id === a.payload._id);
        if (idx >= 0) s.filings[idx] = a.payload;
        if (s.selected?._id === a.payload._id) { s.selected = a.payload; s.selectedFiling = a.payload; }
      })
      .addCase(deleteITRFiling.fulfilled, (s, a) => {
        s.filings = s.filings.filter(f => f._id !== a.payload);
        if (s.selected?._id === a.payload) { s.selected = null; s.selectedFiling = null; }
      });
  },
});

export const { setFilter, setSearchQuery, setSelected, setSelectedFiling, updateStatus } = itrSlice.actions;

// ─── All aliases pages use ───────────────────────────────────────────────────
export const addFiling    = createITRFiling;
export const addITRFiling = createITRFiling;
// updateFiling wraps updateITRFiling — pages call: updateFiling({ id, changes })
// but new thunk expects: { id, data } — bridge both signatures
export const updateFiling = ({ id, changes, data }) => updateITRFiling({ id, data: data || changes });
export const removeFiling    = deleteITRFiling;
export const removeITRFiling = deleteITRFiling;
export const editITRFiling   = updateITRFiling;

export default itrSlice.reducer;
