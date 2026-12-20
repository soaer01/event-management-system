/* Sharing a plan without a server.
 *
 * The whole plan is packed into the link. That is what lets this run on a free
 * static host and still work for other people: anyone who opens the link gets
 * the shortlist, and their votes ride back in a link of their own.
 *
 * Only what is needed to show the shortlist is packed, kept short because
 * browsers and chat apps mangle very long URLs.
 */

const VERSION = 2;

/** base64url, so a plan survives being pasted into a chat message. */
const toBase64Url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64Url = (s) => {
  const padded = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
};

/** Shorten the keys; a dozen events in a URL adds up. */
const PACK = { id: 'i', name: 'n', startsAt: 's', venue: 'v', city: 'c', url: 'u', imageUrl: 'm', priceText: 'p', category: 'g' };

export function encodePlan(plan) {
  if (!plan?.events?.length) throw new Error('Add at least one event before sharing.');
  const compact = {
    v: VERSION,
    t: plan.title || '',
    b: plan.budgetPerPerson || 0,
    e: plan.events.slice(0, 12).map((ev) => {
      const out = {};
      for (const [full, short] of Object.entries(PACK)) if (ev[full]) out[short] = ev[full];
      return out;
    }),
  };
  const json = JSON.stringify(compact);
  return toBase64Url(new TextEncoder().encode(json));
}

export function decodePlan(token) {
  if (!token) return null;
  let parsed;
  try {
    parsed = JSON.parse(new TextDecoder().decode(fromBase64Url(token)));
  } catch {
    throw new Error('That link is damaged. Ask whoever sent it to share it again.');
  }
  if (parsed.v !== VERSION) throw new Error('That link was made by a different version of the planner.');
  const unpack = (ev) => {
    const out = {};
    for (const [full, short] of Object.entries(PACK)) if (ev[short] !== undefined) out[full] = ev[short];
    return out;
  };
  return {
    title: parsed.t || 'Our outing',
    budgetPerPerson: Number(parsed.b) || 0,
    events: (parsed.e || []).map(unpack).filter((e) => e.id && e.name),
  };
}

/** Votes travel separately, so a reply link stays short. */
export function encodeVotes(name, votes) {
  return toBase64Url(new TextEncoder().encode(JSON.stringify({ n: name, v: votes })));
}

export function decodeVotes(token) {
  try {
    const { n, v } = JSON.parse(new TextDecoder().decode(fromBase64Url(token)));
    if (!n || typeof v !== 'object') return null;
    return { name: String(n).slice(0, 40), votes: v };
  } catch {
    return null;
  }
}

export function planUrl(plan, origin = window.location.origin) {
  return `${origin}/vote#${encodePlan(plan)}`;
}
