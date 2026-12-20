export default function About() {
  return (
    <>
      <div className="head">
        <h1>How this works</h1>
        <p>A planner for a group outing: find events, shortlist them, let everyone vote, put the winner in the calendar.</p>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))' }}>
        <section className="panel">
          <h2>No accounts, no server</h2>
          <p>The whole plan is packed into the link you share. Whoever opens it gets the shortlist, votes, and sends a link back with their answers. Nothing is stored anywhere but the browsers of the people involved.</p>
          <p>That is also why it costs nothing to run and never goes to sleep: the pages are static files, and the only server-side code is a small function that searches for events.</p>
        </section>

        <section className="panel">
          <h2>How the votes are counted</h2>
          <p>Yes counts two, maybe counts one, no counts nothing. An option everybody can live with usually beats one that half the group loves and half cannot make, so a tie is broken towards whichever has fewer objections.</p>
          <p>The bar on each option shows the split, and the plan says who has not voted yet.</p>
        </section>

        <section className="panel">
          <h2>Where the events come from</h2>
          <p>The Ticketmaster Discovery API, through a serverless function that holds the key. The key never reaches the browser, and the function caches each search at the edge so repeat searches do not spend the quota.</p>
          <p>Without a key the app falls back to a few sample events, and if you go offline it shows the last results it had.</p>
        </section>

        <section className="panel">
          <h2>Calendar files</h2>
          <p>The winner exports as a standard <code className="mono">.ics</code> file, with the venue, a link to tickets and a reminder two hours before. It opens in Google Calendar, Apple Calendar and Outlook.</p>
          <p>It is written by hand to the RFC 5545 rules, including escaping and the 75-character line folding that trips most exports up.</p>
        </section>
      </div>

      <section className="panel" style={{ marginTop: 18 }}>
        <h2>What changed from version one</h2>
        <p>The first version was a course project: search Ticketmaster, sign up, register for an event. It kept a list of users in <code className="mono">localStorage</code> with their passwords in plain text, which looked like a login but protected nothing.</p>
        <p>This version drops accounts entirely. There is nothing to protect because there is nothing to steal: a plan is a link, a vote is a link, and the only identity is the name someone types. The API key moved to a serverless function, the build moved from Create React App to Vite, and the parts that are easy to get wrong — calendar files, link encoding, vote counting — have tests.</p>
      </section>

      <p className="note" style={{ marginTop: 20 }}>
        Built by <a href="https://www.linkedin.com/in/afzal-phoenix-soaer">Mian Afzal Saeed</a>.
        Source on <a href="https://github.com/soaer01/event-management-system">GitHub</a>.
      </p>
    </>
  );
}
