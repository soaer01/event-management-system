import { configureStore, createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { searchEvents } from '../lib/api.js';

const PLAN_KEY = 'outing.plan';

const loadPlan = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(PLAN_KEY) || 'null');
    if (saved?.events) return saved;
  } catch { /* a damaged plan should not stop the app starting */ }
  return { title: 'Our outing', budgetPerPerson: 0, events: [], ballots: {}, you: '' };
};

export const runSearch = createAsyncThunk('search/run', async (filters, { signal }) =>
  searchEvents(filters, signal));

const search = createSlice({
  name: 'search',
  initialState: { filters: { q: '', city: '', category: '' }, events: [], status: 'idle', source: null, error: null },
  reducers: {
    setFilter: (s, a) => { s.filters[a.payload.key] = a.payload.value; },
    clearFilters: (s) => { s.filters = { q: '', city: '', category: '' }; },
  },
  extraReducers: (b) => b
    .addCase(runSearch.pending, (s) => { s.status = 'loading'; s.error = null; })
    .addCase(runSearch.fulfilled, (s, a) => {
      s.status = 'ready';
      s.events = a.payload.events;
      s.source = a.payload.source;
      s.error = a.payload.error ?? null;
    })
    .addCase(runSearch.rejected, (s, a) => {
      if (a.meta.aborted) return;        // a newer search replaced this one
      s.status = 'error';
      s.error = a.error.message;
    }),
});

const plan = createSlice({
  name: 'plan',
  initialState: loadPlan(),
  reducers: {
    rename: (s, a) => { s.title = a.payload.slice(0, 80); },
    setBudget: (s, a) => { s.budgetPerPerson = Math.max(0, Number(a.payload) || 0); },
    setYou: (s, a) => { s.you = a.payload.slice(0, 40); },
    shortlist: (s, a) => {
      if (s.events.some((e) => e.id === a.payload.id)) return;
      if (s.events.length >= 12) return;  // a plan nobody can read is not a plan
      s.events.push(a.payload);
    },
    remove: (s, a) => {
      s.events = s.events.filter((e) => e.id !== a.payload);
      for (const person of Object.keys(s.ballots)) delete s.ballots[person][a.payload];
    },
    vote: (s, a) => {
      const { person, eventId, choice } = a.payload;
      if (!person) return;
      s.ballots[person] ??= {};
      if (s.ballots[person][eventId] === choice) delete s.ballots[person][eventId];
      else s.ballots[person][eventId] = choice;
    },
    mergeBallot: (s, a) => {
      const { name, votes } = a.payload;
      s.ballots[name] = { ...s.ballots[name], ...votes };
    },
    dropPerson: (s, a) => { delete s.ballots[a.payload]; },
    replace: (_s, a) => ({ ballots: {}, you: '', ...a.payload }),
    reset: () => ({ title: 'Our outing', budgetPerPerson: 0, events: [], ballots: {}, you: '' }),
  },
});

export const searchActions = search.actions;
export const planActions = plan.actions;

export const store = configureStore({
  reducer: { search: search.reducer, plan: plan.reducer },
});

// The plan is the thing worth keeping; search results are disposable.
store.subscribe(() => {
  try { localStorage.setItem(PLAN_KEY, JSON.stringify(store.getState().plan)); }
  catch { /* private browsing can refuse storage; the app still works in memory */ }
});
