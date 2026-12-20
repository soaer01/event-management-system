import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { planActions } from '../store/index.js';
import { tally, pending } from '../lib/tally.js';
import { planUrl } from '../lib/planCodec.js';
import { downloadICS } from '../lib/ics.js';
import { costCheck, formatWhen, mapsUrl, priceLine } from '../lib/format.js';

export default function Plan() {
  const dispatch = useDispatch();
  const plan = useSelector((s) => s.plan);
  const [copied, setCopied] = useState(null);
  const result = useMemo(() => tally(plan.events, plan.ballots), [plan.events, plan.ballots]);
  const waiting = pending(plan.events, plan.ballots);

  if (!plan.events.length) {
    return (
      <div className="empty">
        <h2>Nothing on the shortlist yet</h2>
        <p style={{ margin: '0 auto 14px' }}>Find a few events you would all go to, then come back here to share them.</p>
        <Link className="btn primary" to="/">Find events</Link>
      </div>
    );
  }

  const share = async () => {
    const url = planUrl(plan);
    try {
      if (navigator.share) await navigator.share({ title: plan.title, text: 'Which of these should we go to?', url });
      else { await navigator.clipboard.writeText(url); setCopied('Link copied. Paste it to your friends.'); }
    } catch {
      setCopied(url);
    }
  };

  return (
    <>
      <div className="head spread">
        <div>
          <h1>{plan.title}</h1>
          <p>{plan.events.length} options, {result.people.length} {result.people.length === 1 ? 'person' : 'people'} voting.</p>
        </div>
        <div className="row">
          <button className="btn primary" onClick={share}>Share for voting</button>
          <Link className="btn" to="/">Add more</Link>
        </div>
      </div>

      {copied && <p className="note" style={{ marginBottom: 16, wordBreak: 'break-all' }}>{copied}</p>}

      {result.winner && result.winner.voted > 0 && (
        <section className="panel winner" style={{ marginBottom: 20 }}>
          <div className="spread">
            <div>
              <span className="tag" style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}>
                {result.contested ? 'Tied in front' : 'In front'}
              </span>
              <h2 style={{ margin: '7px 0 4px' }}>{result.winner.event.name}</h2>
              <p className="mono" style={{ margin: 0, color: 'var(--muted)' }}>
                {formatWhen(result.winner.event.startsAt, result.winner.event.dateTbd)}
                {result.winner.event.venue ? ` · ${result.winner.event.venue}` : ''}
              </p>
              <p style={{ margin: '8px 0 0', color: 'var(--muted)' }}>
                {result.winner.yes} yes, {result.winner.maybe} maybe, {result.winner.no} no
                {waiting.length > 0 && ` · waiting on ${waiting.join(', ')}`}
              </p>
            </div>
            <div className="row">
              <button className="btn primary" onClick={() => downloadICS(result.winner.event, { planName: plan.title, organiser: plan.you })}>
                Add to calendar
              </button>
              {mapsUrl(result.winner.event) && (
                <a className="btn quiet" href={mapsUrl(result.winner.event)} target="_blank" rel="noreferrer">Directions</a>
              )}
            </div>
          </div>
          {result.contested && (
            <p className="note warn" style={{ marginTop: 13 }}>
              Two options are level. Someone still to vote will break the tie.
            </p>
          )}
        </section>
      )}

      <div className="grid" style={{ gap: 11 }}>
        {result.rows.map((row, i) => {
          const budget = costCheck(row.event, plan.budgetPerPerson);
          return (
            <article key={row.event.id} className="stub">
              <div className="no">{i + 1}</div>
              <div style={{ minWidth: 0 }}>
                <h3 style={{ marginBottom: 3 }}>{row.event.name}</h3>
                <p className="mono" style={{ margin: 0, fontSize: 12.5, color: 'var(--muted)' }}>
                  {formatWhen(row.event.startsAt, row.event.dateTbd)}
                  {row.event.venue ? ` · ${row.event.venue}` : ''} · {priceLine(row.event)}
                </p>
                {budget?.over && (
                  <p style={{ margin: '5px 0 0', fontSize: 13, color: 'var(--no)' }}>
                    {budget.currency}{budget.difference} over the budget each
                  </p>
                )}
                <div className="row" style={{ marginTop: 8, gap: 9 }}>
                  <span className="bar" style={{ width: 128 }}>
                    {row.yes > 0 && <i className="y" style={{ width: `${(row.yes / Math.max(row.voted, 1)) * 100}%` }} />}
                    {row.maybe > 0 && <i className="m" style={{ width: `${(row.maybe / Math.max(row.voted, 1)) * 100}%` }} />}
                    {row.no > 0 && <i className="n" style={{ width: `${(row.no / Math.max(row.voted, 1)) * 100}%` }} />}
                  </span>
                  <span className="mono" style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                    {row.voted ? `${row.yes}/${row.maybe}/${row.no}` : 'no votes yet'}
                  </span>
                </div>
              </div>
              <div className="actions row" style={{ gap: 7 }}>
                {row.event.url && <a className="btn small quiet" href={row.event.url} target="_blank" rel="noreferrer">Tickets</a>}
                <button className="btn small quiet" onClick={() => dispatch(planActions.remove(row.event.id))}>Remove</button>
              </div>
            </article>
          );
        })}
      </div>

      <section className="panel" style={{ marginTop: 22 }}>
        <h2 style={{ marginBottom: 12 }}>Settings</h2>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <div>
            <label htmlFor="title">Plan name</label>
            <input id="title" type="text" value={plan.title} onChange={(e) => dispatch(planActions.rename(e.target.value))} />
          </div>
          <div>
            <label htmlFor="budget">Budget each</label>
            <input id="budget" type="number" min="0" value={plan.budgetPerPerson || ''} placeholder="No limit"
              onChange={(e) => dispatch(planActions.setBudget(e.target.value))} />
          </div>
          <div>
            <label htmlFor="you">Your name</label>
            <input id="you" type="text" value={plan.you} placeholder="So your votes are labelled"
              onChange={(e) => dispatch(planActions.setYou(e.target.value))} />
          </div>
        </div>

        {result.people.length > 0 && (
          <>
            <h3 style={{ margin: '18px 0 8px' }}>Who has voted</h3>
            <div className="row">
              {result.people.map((person) => (
                <span key={person} className="tag" style={{ display: 'inline-flex', gap: 7, alignItems: 'center' }}>
                  {person}
                  <button className="btn small quiet" style={{ padding: '0 5px', borderWidth: 0 }}
                    onClick={() => dispatch(planActions.dropPerson(person))} aria-label={`Remove ${person}`}>×</button>
                </span>
              ))}
            </div>
          </>
        )}
        <p className="row" style={{ marginTop: 16 }}>
          <Link className="btn" to="/vote">Cast your own votes</Link>
          <button className="btn quiet" onClick={() => { if (confirm('Clear this plan and start again?')) dispatch(planActions.reset()); }}>
            Start a new plan
          </button>
        </p>
      </section>
    </>
  );
}
