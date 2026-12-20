import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { planActions, runSearch, searchActions } from '../store/index.js';
import EventCard from '../components/EventCard.jsx';

const CATEGORIES = ['', 'Music', 'Sports', 'Arts & Theatre', 'Film', 'Miscellaneous'];

export default function Discover() {
  const dispatch = useDispatch();
  const { filters, events, status, source, error } = useSelector((s) => s.search);
  const plan = useSelector((s) => s.plan);
  const shortlisted = new Set(plan.events.map((e) => e.id));
  const promise = useRef(null);

  const go = () => {
    promise.current?.abort();            // drop the previous search, not its results on top of the new ones
    promise.current = dispatch(runSearch(filters));
  };
  useEffect(() => { go(); return () => promise.current?.abort(); }, []);

  return (
    <>
      <div className="head">
        <h1>Find something to do</h1>
        <p>Search live events, shortlist the ones that could work, then send the list to your friends to vote on.</p>
      </div>

      <form className="filters" onSubmit={(e) => { e.preventDefault(); go(); }}>
        <div>
          <label htmlFor="q">What</label>
          <input id="q" type="search" value={filters.q} placeholder="Band, team, show"
            onChange={(e) => dispatch(searchActions.setFilter({ key: 'q', value: e.target.value }))} />
        </div>
        <div>
          <label htmlFor="city">Where</label>
          <input id="city" type="text" value={filters.city} placeholder="City"
            onChange={(e) => dispatch(searchActions.setFilter({ key: 'city', value: e.target.value }))} />
        </div>
        <div>
          <label htmlFor="cat">Kind</label>
          <select id="cat" value={filters.category}
            onChange={(e) => dispatch(searchActions.setFilter({ key: 'category', value: e.target.value }))}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c || 'Anything'}</option>)}
          </select>
        </div>
        <button className="btn primary" type="submit" disabled={status === 'loading'}>
          {status === 'loading' ? 'Searching…' : 'Search'}
        </button>
      </form>

      <Banner source={source} error={error} count={events.length} />

      {status === 'loading' && !events.length ? (
        <div className="grid events" style={{ marginTop: 18 }}>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="card"><div className="thumb skeleton" /><div className="pad"><div className="skeleton" style={{ height: 19, width: '72%' }} /><div className="skeleton" style={{ height: 13, width: '48%' }} /></div></div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="empty">
          <h2>Nothing found</h2>
          <p style={{ margin: '0 auto' }}>Try a different city, or clear the filters and browse what is on.</p>
          <button className="btn" style={{ marginTop: 12 }} onClick={() => { dispatch(searchActions.clearFilters()); go(); }}>Clear filters</button>
        </div>
      ) : (
        <div className="grid events" style={{ marginTop: 18 }}>
          {events.map((event) => (
            <EventCard key={event.id} event={event} added={shortlisted.has(event.id)}
              onAdd={(e) => dispatch(planActions.shortlist(e))} />
          ))}
        </div>
      )}

      {plan.events.length > 0 && (
        <p className="row" style={{ marginTop: 22 }}>
          <Link className="btn primary" to="/plan">
            {plan.events.length} on the shortlist — open the plan
          </Link>
        </p>
      )}
    </>
  );
}

function Banner({ source, error, count }) {
  if (source === 'sample') {
    return <p className="note warn" style={{ marginTop: 14 }}>
      Showing sample events, because this copy has no Ticketmaster key. Everything else works: shortlist them, share the link, vote, export the calendar file.
    </p>;
  }
  if (source === 'cache') {
    return <p className="note warn" style={{ marginTop: 14 }}>You appear to be offline. These are the results from last time.</p>;
  }
  if (error) return <p className="note warn" style={{ marginTop: 14 }}>{error}</p>;
  if (source === 'live' && count) return <p className="note" style={{ marginTop: 14 }}>{count} events, soonest first.</p>;
  return null;
}
