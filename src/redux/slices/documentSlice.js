import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { documentsAPI } from '@/services/api';

export const fetchDocuments = createAsyncThunk('documents/fetchAll', async (params, { rejectWithValue }) => {
  try { return await documentsAPI.getAll(params); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to fetch documents'); }
});

export const createDocument = createAsyncThunk('documents/create', async (body, { rejectWithValue }) => {
  try { return await documentsAPI.create(body); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to create document'); }
});

export const updateDocument = createAsyncThunk('documents/update', async (payload, { rejectWithValue }) => {
  const id   = payload.id || payload._id;
  const data = payload.data || payload.changes || (() => { const p = { ...payload }; delete p.id; delete p._id; return p; })();
  try { return await documentsAPI.update(id, data); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to update document'); }
});

export const deleteDocument = createAsyncThunk('documents/delete', async (id, { rejectWithValue }) => {
  try { await documentsAPI.remove(id); return id; }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to delete document'); }
});

const documentSlice = createSlice({
  name: 'documents',
  initialState: { documents: [], loading: false, error: null, filter: 'all', searchQuery: '' },
  reducers: {
    setFilter:        (state, a) => { state.filter = a.payload; },
    setSearchQuery:   (state, a) => { state.searchQuery = a.payload; },
    // Inline doc status update (optimistic)
    updateDocStatus: (state, a) => {
      const doc = state.documents.find(d => d._id === a.payload.id || d.id === a.payload.id);
      if (doc) doc.status = a.payload.status;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDocuments.pending,   (s) => { s.loading = true; s.error = null; })
      .addCase(fetchDocuments.fulfilled, (s, a) => { s.loading = false; s.documents = a.payload || []; })
      .addCase(fetchDocuments.rejected,  (s, a) => { s.loading = false; s.error = a.payload; })
      .addCase(createDocument.fulfilled, (s, a) => { s.documents.unshift(a.payload); })
      .addCase(updateDocument.fulfilled, (s, a) => {
        const idx = s.documents.findIndex(d => d._id === a.payload._id);
        if (idx >= 0) s.documents[idx] = a.payload;
      })
      .addCase(deleteDocument.fulfilled, (s, a) => {
        s.documents = s.documents.filter(d => d._id !== a.payload && d.id !== a.payload);
      });
  },
});

export const { setFilter, setSearchQuery, updateDocStatus } = documentSlice.actions;

// Aliases
export const addDocument    = createDocument;
export const editDocument   = updateDocument;
export const removeDocument = deleteDocument;

export default documentSlice.reducer;
