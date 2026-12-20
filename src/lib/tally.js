/* Working out what the group chose.
 *
 * Yes counts two, maybe counts one, no counts nothing and also records an
 * objection. An option everyone can live with usually beats one that half the
 * group loves and half cannot make, so ties break towards fewer objections.
 */

export const CHOICES = ['yes', 'maybe', 'no'];
export const WEIGHT = { yes: 2, maybe: 1, no: 0 };

export function tally(events, ballots) {
  const people = Object.keys(ballots);
  const rows = events.map((event) => {
    const counts = { yes: 0, maybe: 0, no: 0, missing: 0 };
    for (const person of people) {
      const choice = ballots[person]?.[event.id];
      if (CHOICES.includes(choice)) counts[choice] += 1;
      else counts.missing += 1;
    }
    const score = counts.yes * WEIGHT.yes + counts.maybe * WEIGHT.maybe;
    const voted = counts.yes + counts.maybe + counts.no;
    return {
      event,
      ...counts,
      voted,
      score,
      // Share of the best possible score, so options stay comparable when some
      // people have not voted yet.
      support: voted ? score / (voted * WEIGHT.yes) : 0,
    };
  });

  rows.sort((a, b) =>
    b.score - a.score ||
    a.no - b.no ||
    b.yes - a.yes ||
    new Date(a.event.startsAt || 0) - new Date(b.event.startsAt || 0));

  const winner = rows.find((r) => r.voted > 0) ?? null;
  const contested = winner && rows[1] && rows[1].score === winner.score;
  return { rows, winner, contested: Boolean(contested), people };
}

/** Who has not voted yet, so the organiser knows who to chase. */
export function pending(events, ballots) {
  return Object.entries(ballots)
    .filter(([, votes]) => events.some((e) => !CHOICES.includes(votes?.[e.id])))
    .map(([name]) => name);
}
