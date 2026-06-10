import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { clientsAPI, leadsAPI } from '@/services/api';

// ─── Leads Thunks ────────────────────────────────────────────────────────────
export const fetchLeads = createAsyncThunk('crm/fetchLeads', async (params, { rejectWithValue }) => {
  try { return await leadsAPI.getAll(params); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to fetch leads'); }
});

export const createLeadThunk = createAsyncThunk('crm/createLead', async (body, { rejectWithValue }) => {
  try { return await leadsAPI.create(body); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to create lead'); }
});

export const updateLeadThunk = createAsyncThunk('crm/updateLead', async (payload, { rejectWithValue }) => {
  // Accept both { id, data } and flat payload with id field
  const id   = payload.id || payload._id;
  const data = payload.data || payload.changes || (() => { const p = { ...payload }; delete p.id; delete p._id; return p; })();
  try { return await leadsAPI.update(id, data); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to update lead'); }
});

export const deleteLeadThunk = createAsyncThunk('crm/deleteLead', async (id, { rejectWithValue }) => {
  try { await leadsAPI.remove(id); return id; }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to delete lead'); }
});

// ─── Clients Thunks ──────────────────────────────────────────────────────────
export const fetchClients = createAsyncThunk('crm/fetchClients', async (params, { rejectWithValue }) => {
  try { return await clientsAPI.getAll(params); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to fetch clients'); }
});

export const createClientThunk = createAsyncThunk('crm/createClient', async (body, { rejectWithValue }) => {
  try { return await clientsAPI.create(body); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to create client'); }
});

export const updateClientThunk = createAsyncThunk('crm/updateClient', async (payload, { rejectWithValue }) => {
  const id   = payload.id || payload._id;
  const data = payload.data || payload.changes || (() => { const p = { ...payload }; delete p.id; delete p._id; return p; })();
  try { return await clientsAPI.update(id, data); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to update client'); }
});

export const deleteClientThunk = createAsyncThunk('crm/deleteClient', async (id, { rejectWithValue }) => {
  try { await clientsAPI.remove(id); return id; }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to delete client'); }
});

// ─── Slice ───────────────────────────────────────────────────────────────────
const crmSlice = createSlice({
  name: 'crm',
  initialState: {
    leads: [], clients: [], loading: false, error: null,
    selectedLead: null, selectedClient: null, searchQuery: '',
  },
  reducers: {
    setSelectedLead:   (state, a) => { state.selectedLead   = a.payload; },
    setSelectedClient: (state, a) => { state.selectedClient = a.payload; },
    setSearchQuery:    (state, a) => { state.searchQuery    = a.payload; },
    // Optimistic local update — pages call this for instant UI feedback
    updateLeadStatus: (state, a) => {
      const lead = state.leads.find(l => l._id === a.payload.id || l.id === a.payload.id);
      if (lead) lead.status = a.payload.status;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchLeads
      .addCase(fetchLeads.pending,   (s) => { s.loading = true; s.error = null; })
      .addCase(fetchLeads.fulfilled, (s, a) => { s.loading = false; s.leads = a.payload || []; })
      .addCase(fetchLeads.rejected,  (s, a) => { s.loading = false; s.error = a.payload; })
      // fetchClients
      .addCase(fetchClients.pending,   (s) => { s.loading = true; s.error = null; })
      .addCase(fetchClients.fulfilled, (s, a) => { s.loading = false; s.clients = a.payload || []; })
      .addCase(fetchClients.rejected,  (s, a) => { s.loading = false; s.error = a.payload; })
      // createLead
      .addCase(createLeadThunk.fulfilled, (s, a) => { s.leads.unshift(a.payload); })
      // updateLead
      .addCase(updateLeadThunk.fulfilled, (s, a) => {
        const idx = s.leads.findIndex(l => l._id === a.payload._id);
        if (idx >= 0) s.leads[idx] = a.payload;
        if (s.selectedLead?._id === a.payload._id) s.selectedLead = a.payload;
      })
      // deleteLead
      .addCase(deleteLeadThunk.fulfilled, (s, a) => {
        s.leads = s.leads.filter(l => l._id !== a.payload && l.id !== a.payload);
        if (s.selectedLead?._id === a.payload || s.selectedLead?.id === a.payload) s.selectedLead = null;
      })
      // createClient
      .addCase(createClientThunk.fulfilled, (s, a) => { s.clients.unshift(a.payload); })
      // updateClient
      .addCase(updateClientThunk.fulfilled, (s, a) => {
        const idx = s.clients.findIndex(c => c._id === a.payload._id);
        if (idx >= 0) s.clients[idx] = a.payload;
        if (s.selectedClient?._id === a.payload._id) s.selectedClient = a.payload;
      })
      // deleteClient
      .addCase(deleteClientThunk.fulfilled, (s, a) => {
        s.clients = s.clients.filter(c => c._id !== a.payload && c.id !== a.payload);
        if (s.selectedClient?._id === a.payload || s.selectedClient?.id === a.payload) s.selectedClient = null;
      });
  },
});

export const { setSelectedLead, setSelectedClient, setSearchQuery, updateLeadStatus } = crmSlice.actions;

// ─── All aliases pages use ───────────────────────────────────────────────────
export const addLead      = createLeadThunk;
export const updateLead   = updateLeadThunk;
export const deleteLead   = deleteLeadThunk;
export const addClient    = createClientThunk;
export const updateClient = updateClientThunk;
export const deleteClient = deleteClientThunk;

export default crmSlice.reducer;
