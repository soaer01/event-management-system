# Outing Planner

Find live events, shortlist the ones that could work, send the list to your friends, and put whatever wins in everyone's calendar.

![Find, shortlist, vote, calendar](docs/banner.svg)

**No accounts. No database. The plan is the link.**

```bash
npm install
npm run dev     # http://localhost:5179
npm test        # 25 checks on calendar files, share links and vote counting
```

---

## The problem it solves

Deciding where six people are going on Friday normally happens in a group chat: someone pastes four links, three people reply, two of them are talking about different events, and the one who was going to book forgets which was which.

This turns that into something with a shape. One person builds a shortlist, shares one link, everyone taps yes, maybe or no, and the result is a ranked list with a winner and a calendar file.

## How it works without a server

The whole plan is packed into the link that gets shared. Someone opening it gets the shortlist straight from the URL; their votes go back the same way. Nothing is stored anywhere except in the browsers of the people involved.

That is a design decision with consequences worth stating plainly:

- **It costs nothing to run and never sleeps.** The pages are static files on a CDN. The only server-side code is one function that searches for events.
- **There is nothing to breach.** No user table, no passwords, no personal data at rest.
- **It stays small.** A plan is capped at twelve events so the link survives being pasted into a chat app. Three events comes to about 675 characters.
- **It is not real time.** Votes come back when someone sends them, not the instant they tap. For deciding on a Friday night, that is enough.

## What it does

| | |
|---|---|
| **Find events** | Searches the Ticketmaster Discovery API by keyword, city and kind. Falls back to the last results when offline, and to a few bundled samples when the deployment has no API key. |
| **Shortlist** | Up to twelve options, kept in this browser. |
| **Share** | One link carries the whole plan. Uses the system share sheet on a phone, the clipboard everywhere else. |
| **Vote** | Yes, maybe or no on each option. Tapping the same answer again clears it. |
| **Results** | Ranked by support, with the split shown per option, who has not voted yet, and a warning when two options are level. |
| **Calendar** | The winner exports as a standard `.ics` with the venue, a ticket link and a reminder two hours before. |
| **Budget** | Set an amount per person and anything over it is flagged. |

### How the votes are counted

Yes counts two, maybe counts one, no counts nothing and also records an objection.

An option everyone can live with usually beats one that half the group loves and half cannot make, so ties break towards fewer objections, then more yeses, then the earlier date. Support is measured against the people who have actually voted, so the ranking still means something while answers are arriving.

```
Jazz night     Ali yes(2) + Sana maybe(1) = 3, no objections
Football       Ali maybe(1) + Sana yes(2) = 3, no objections   → level, earlier date wins
Comedy         Ali no + Sana no           = 0, two objections
```

## The API key

Ticketmaster needs a key, and a key in client-side JavaScript is a key anyone can read out of the network tab and spend.

It lives in a serverless function instead. The browser calls `/api/events`, the function adds the key and forwards the request, and the response is cached at the edge for five minutes, which also keeps the free quota intact.

Set `TICKETMASTER_API_KEY` on the deployment ([free key here](https://developer.ticketmaster.com)). Without one the app serves a handful of clearly marked sample events, so a visitor can still try the whole flow.

## Deploying

**Vercel** — `vercel.json` is set up; `api/events.js` runs on the Edge runtime.

```bash
vercel deploy --prod
```

**Netlify** — `netlify.toml` is set up; `netlify/functions/events.mjs` re-exports the same handler at the same path.

```bash
netlify deploy --prod
```

Both serve the app from a CDN and the function on demand, which is what keeps it inside a free plan without going to sleep.

## What changed from version one

The first version was a course project: search Ticketmaster, sign up, log in, register for an event.

| Then | Now |
|---|---|
| A list of users in `localStorage`, **passwords in plain text**, compared on login | No accounts at all. Identity is the name someone types on their own device. There is nothing to steal. |
| The Ticketmaster key compiled into the bundle, readable by anyone | The key lives in a serverless function and never reaches the browser |
| Bookings only existed on the one device that made them | A plan travels as a link, so it works for the group it was built for |
| Create React App, `react-scripts` 5 | Vite, with a dev server that runs the API function as middleware |
| No tests | 25 checks on the parts that are easy to get quietly wrong |
| Nothing after the booking | Calendar export, directions, budget check |

Redux Toolkit, React Router and the component structure carried over; the data model underneath them did not.

## Tests

```bash
npm test
```

Three areas, chosen because a bug in any of them is silent:

- **Calendar files.** RFC 5545 escaping, 75-character line folding, CRLF endings, UTC timestamps. A `.ics` that is subtly wrong opens as an empty calendar with no error.
- **Share links.** Round trip, base64url safety, version rejection, the twelve-event cap, and a readable message for a damaged link.
- **Vote counting.** Weighting, the split-group case, tie-breaking, support while votes are outstanding, and who is still to vote.

## Layout

```
api/events.js            Ticketmaster behind a serverless function
netlify/functions/       the same handler, Netlify's layout
src/lib/ics.js           calendar files, written to the standard
src/lib/planCodec.js     packing a plan into a link
src/lib/tally.js         counting votes
src/lib/api.js           search, with offline and sample fallbacks
src/store/index.js       Redux Toolkit: search and plan
src/pages/               Discover, Plan, Vote, About
test/run.mjs             the checks above
```

## Credits

Event data from the [Ticketmaster Discovery API](https://developer.ticketmaster.com). Built by [Mian Afzal Saeed](https://www.linkedin.com/in/afzal-phoenix-soaer).
