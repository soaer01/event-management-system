import { formatWhen, priceLine } from '../lib/format.js';

export default function EventCard({ event, onAdd, added, children }) {
  return (
    <article className="card">
      <div className="thumb" style={event.imageUrl ? { backgroundImage: `url(${event.imageUrl})` } : undefined}>
        {!event.imageUrl && <span>{(event.category ?? event.name).slice(0, 2)}</span>}
      </div>
      <div className="pad">
        <div className="row" style={{ gap: 6 }}>
          {event.category && <span className="tag">{event.category}</span>}
          {event.sample && <span className="tag sample">Sample</span>}
        </div>
        <h3>{event.name}</h3>
        <div className="meta">
          <span className="when">{formatWhen(event.startsAt, event.dateTbd)}</span>
          <span>{[event.venue, event.city].filter(Boolean).join(' · ') || 'Venue to be confirmed'}</span>
          <span>{priceLine(event)}</span>
        </div>
        <div className="actions">
          {onAdd && (
            <button className={`btn small ${added ? 'quiet' : 'primary'}`} onClick={() => onAdd(event)} disabled={added}>
              {added ? 'On the shortlist' : 'Add to shortlist'}
            </button>
          )}
          {event.url && <a className="btn small quiet" href={event.url} target="_blank" rel="noreferrer">Tickets</a>}
          {children}
        </div>
      </div>
    </article>
  );
}
