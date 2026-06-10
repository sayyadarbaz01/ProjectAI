import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoicesAPI } from '@/services/api';

export const fetchInvoices = createAsyncThunk('payments/fetchAll', async (params, { rejectWithValue }) => {
  try { return await invoicesAPI.getAll(params); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to fetch invoices'); }
});

export const createInvoice = createAsyncThunk('payments/create', async (body, { rejectWithValue }) => {
  try { return await invoicesAPI.create(body); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to create invoice'); }
});

export const updateInvoice = createAsyncThunk('payments/update', async (payload, { rejectWithValue }) => {
  const id   = payload.id || payload._id;
  const data = payload.data || payload.changes || (() => { const p = { ...payload }; delete p.id; delete p._id; return p; })();
  try { return await invoicesAPI.update(id, data); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to update invoice'); }
});

export const deleteInvoice = createAsyncThunk('payments/delete', async (id, { rejectWithValue }) => {
  try { await invoicesAPI.remove(id); return id; }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to delete invoice'); }
});

const paymentSlice = createSlice({
  name: 'payments',
  initialState: { invoices: [], loading: false, error: null, selectedInvoice: null, filter: 'all', searchQuery: '' },
  reducers: {
    setFilter:          (state, a) => { state.filter = a.payload; },
    setSearchQuery:     (state, a) => { state.searchQuery = a.payload; },
    setSelectedInvoice: (state, a) => { state.selectedInvoice = a.payload; },
    // Optimistic status update
    updateInvoiceStatus: (state, a) => {
      const inv = state.invoices.find(i => i._id === a.payload.id || i.id === a.payload.id);
      if (inv) inv.status = a.payload.status;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInvoices.pending,   (s) => { s.loading = true; s.error = null; })
      .addCase(fetchInvoices.fulfilled, (s, a) => { s.loading = false; s.invoices = a.payload || []; })
      .addCase(fetchInvoices.rejected,  (s, a) => { s.loading = false; s.error = a.payload; })
      .addCase(createInvoice.fulfilled, (s, a) => { s.invoices.unshift(a.payload); })
      .addCase(updateInvoice.fulfilled, (s, a) => {
        const idx = s.invoices.findIndex(i => i._id === a.payload._id);
        if (idx >= 0) s.invoices[idx] = a.payload;
        if (s.selectedInvoice?._id === a.payload._id) s.selectedInvoice = a.payload;
      })
      .addCase(deleteInvoice.fulfilled, (s, a) => {
        s.invoices = s.invoices.filter(i => i._id !== a.payload && i.id !== a.payload);
        if (s.selectedInvoice?._id === a.payload) s.selectedInvoice = null;
      });
  },
});

export const { setFilter, setSearchQuery, setSelectedInvoice, updateInvoiceStatus } = paymentSlice.actions;

// Aliases
export const addInvoice    = createInvoice;
export const editInvoice   = updateInvoice;
export const removeInvoice = deleteInvoice;

export default paymentSlice.reducer;
