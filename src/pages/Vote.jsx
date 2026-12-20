import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { planActions } from '../store/index.js';
import { decodePlan, decodeVotes, encodeVotes } from '../lib/planCodec.js';
import { CHOICES } from '../lib/tally.js';
import { formatWhen, priceLine } from '../lib/format.js';

/**
 * The page a friend opens from the shared link. The plan travels in the URL
 * fragment, so it never reaches a server and no account is needed.
 */
export default function Vote() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const plan = useSelector((s) => s.plan);
  const [name, setName] = useState(plan.you || '');
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(null);

  // A link with a plan in it replaces whatever was open, once, on arrival.
  useEffect(() => {
    const token = hash.replace(/^#/, '');
    if (!token) return;
    const asVotes = decodeVotes(token);
    if (asVotes && plan.events.length) {
      dispatch(planActions.mergeBallot(asVotes));
      navigate('/plan', { replace: true });
      return;
    }
    try {
      const incoming = decodePlan(token);
      if (incoming?.events?.length) dispatch(planActions.replace(incoming));
      navigate('/vote', { replace: true });
    } catch (e) {
      setError(e.message);
    }
  }, [hash]);

  const mine = plan.ballots[name] ?? {};
  const done = useMemo(() => plan.events.every((e) => CHOICES.includes(mine[e.id])), [plan.events, mine]);

  if (error) return <div className="empty"><h2>That link did not work</h2><p style={{ margin: '0 auto' }}>{error}</p></div>;
  if (!plan.events.length) {
    return (
      <div className="empty">
        <h2>No plan open</h2>
        <p style={{ margin: '0 auto 14px' }}>Open a link someone shared with you, or build a shortlist of your own.</p>
        <Link className="btn primary" to="/">Find events</Link>
      </div>
    );
  }

  const send = async () => {
    const token = encodeVotes(name.trim(), mine);
    const url = `${window.location.origin}/vote#${token}`;
    try {
      if (navigator.share) await navigator.share({ title: 'My votes', url });
      else { await navigator.clipboard.writeText(url); setSent('Copied. Send that back to whoever organised it.'); }
    } catch { setSent(url); }
  };

  return (
    <>
      <div className="head">
        <h1>{plan.title}</h1>
        <p>Say which of these you could make. Yes counts double, maybe counts one.</p>
      </div>

      <div className="panel" style={{ marginBottom: 18, maxWidth: 360 }}>
        <label htmlFor="name">Your name</label>
        <input id="name" type="text" value={name} placeholder="So the others know who voted"
          onChange={(e) => { setName(e.target.value); dispatch(planActions.setYou(e.target.value)); }} />
      </div>

      <div className="grid" style={{ gap: 11 }}>
        {plan.events.map((event, i) => (
          <article key={event.id} className="stub">
            <div className="no">{i + 1}</div>
            <div style={{ minWidth: 0 }}>
              <h3 style={{ marginBottom: 3 }}>{event.name}</h3>
              <p className="mono" style={{ margin: 0, fontSize: 12.5, color: 'var(--muted)' }}>
                {formatWhen(event.startsAt, event.dateTbd)}
                {event.venue ? ` · ${event.venue}` : ''} · {priceLine(event)}
              </p>
            </div>
            <div className="votes" role="group" aria-label={`Your vote on ${event.name}`}>
              {CHOICES.map((choice) => (
                <button key={choice} data-choice={choice}
                  aria-pressed={mine[event.id] === choice}
                  disabled={!name.trim()}
                  onClick={() => dispatch(planActions.vote({ person: name.trim(), eventId: event.id, choice }))}>
                  {choice[0].toUpperCase() + choice.slice(1)}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>

      {!name.trim() && <p className="note warn" style={{ marginTop: 16 }}>Put your name in first, so your votes can be counted.</p>}

      <div className="row" style={{ marginTop: 22 }}>
        <button className="btn primary" onClick={send} disabled={!name.trim() || !Object.keys(mine).length}>
          Send my votes back
        </button>
        <Link className="btn" to="/plan">See the results</Link>
        {done && <span className="mono" style={{ color: 'var(--yes)', fontSize: 13 }}>All voted</span>}
      </div>
      {sent && <p className="note" style={{ marginTop: 14, wordBreak: 'break-all' }}>{sent}</p>}
    </>
  );
}
