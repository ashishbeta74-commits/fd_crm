// BMC Price Checks charts: every price check (ride date passed or not) counted by day, hour, place, trip, car and lead time.
// ponytail: counts in JS over every row's values; move to a Mongo $facet if the page grows past ~50k price checks.
import { isoDate } from '../lib/dates.js';

const AIRPORTS = [
  [/laguardia|\blga\b/i, 'LaGuardia (LGA)'],
  [/kennedy|\bjfk\b/i, 'JFK'],
  [/newark|\bewr\b/i, 'Newark (EWR)'],
  [/westchester county airport|\bhpn\b/i, 'Westchester (HPN)'],
  [/teterboro|\bteb\b/i, 'Teterboro (TEB)'],
];

/** "LaGuardia Airport · 94-00 Grand Central Pkwy, ..." -> "LaGuardia (LGA)"; "Omni Berkshire Place · ..." -> "Omni Berkshire Place". */
export function placeName(s) {
  const t = String(s || '').trim();
  if (!t || /^by the hour/i.test(t)) return '';
  for (const [rx, name] of AIRPORTS) if (rx.test(t)) return name;
  return t.split(' · ')[0].split(',')[0].trim();
}

const tripName = (t) => (/hour/i.test(t || '') ? 'By the hour' : t || 'Not recorded');

function top(values, n = 8) {
  const m = new Map();
  for (const v of values) if (v) m.set(v, (m.get(v) || 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([label, count]) => ({ label, count }));
}

const LEAD = ['Same day', '1-2 days', '3-7 days', '8-30 days', '31+ days'];
const leadBucket = (days) => (days <= 0 ? 0 : days <= 2 ? 1 : days <= 7 ? 2 : days <= 30 ? 3 : 4);

const LEAD_DAYS = [[0, 0], [1, 2], [3, 7], [8, 30], [31, Infinity]];
const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EMPTY = { $in: ['', null] };
const anyAirport = (field) => ({ $or: AIRPORTS.map(([rx]) => ({ [field]: rx })) });
const notAirport = (field) => ({ $nor: AIRPORTS.map(([rx]) => ({ [field]: rx })) });
/** The rows placeName() names `name`: an airport by its pattern, any other place by its leading text. */
function placeIs(field, name) {
  const airport = AIRPORTS.find(([, n]) => n === name);
  if (airport) return { [field]: airport[0] };
  return { $and: [{ [field]: new RegExp(`^\\s*${escapeRx(name)}\\s*( · |,|$)`) }, notAirport(field)] };
}

/**
 * `?chart=<dimension>:<value>` (a click on a bar) -> the Mongo filter for exactly the rows that bar counts.
 * Unknown dimension -> null (no filter).
 */
export function chartFilter(spec) {
  const i = String(spec || '').indexOf(':');
  if (i < 0) return null;
  const dim = spec.slice(0, i);
  const value = spec.slice(i + 1);
  const v = (k) => `values.${k}`;
  switch (dim) {
    case 'day':
      return /^\d{4}-\d{2}-\d{2}$/.test(value) ? { [v('checkDate')]: new Date(`${value}T00:00:00Z`) } : null;
    case 'hour':
      return /^\d{1,2}$/.test(value) ? { [v('checkTime')]: new RegExp(`^0?${Number(value)}:`) } : null;
    case 'pickup':
      return placeIs(v('pickup'), value);
    case 'dropoff':
      return placeIs(v('dropoff'), value);
    case 'airport': {
      if (value === 'No airport') return { $and: [notAirport(v('pickup')), notAirport(v('dropoff'))] };
      const airport = AIRPORTS.find(([, n]) => n === value);
      if (!airport) return null;
      // counted under the pickup airport when both ends are airports
      return { $or: [{ [v('pickup')]: airport[0] }, { $and: [notAirport(v('pickup')), { [v('dropoff')]: airport[0] }] }] };
    }
    case 'trip':
      return value === 'By the hour' ? { [v('trip')]: /hour/i } : value === 'Not recorded' ? { [v('trip')]: EMPTY } : { $and: [{ [v('trip')]: value }, { [v('trip')]: { $not: /hour/i } }] };
    case 'car':
      return { [v('carPicked')]: value === 'None picked' ? EMPTY : value };
    case 'lead': {
      const range = LEAD_DAYS[LEAD.indexOf(value)];
      if (!range) return null;
      const days = { $round: [{ $divide: [{ $subtract: [`$${v('rideDate')}`, `$${v('checkDate')}`] }, 86400000] }, 0] };
      return { $expr: { $and: [{ $eq: [{ $type: `$${v('rideDate')}` }, 'date'] }, { $eq: [{ $type: `$${v('checkDate')}` }, 'date'] }, { $gte: [days, range[0]] }, ...(range[1] === Infinity ? [] : [{ $lte: [days, range[1]] }])] } };
    }
    case 'booked':
      return { [v('booked')]: { $nin: ['', null, 'No'] } };
    case 'phone':
    case 'email':
      return { [v(dim)]: { $nin: ['', null] } };
    default:
      return null;
  }
}

/** rows: [{ values }] of the pricechecks workspace. */
export function priceCheckInsights(rows) {
  const v = rows.map((r) => r.values || {});
  const booked = v.filter((x) => x.booked && x.booked !== 'No').length;
  const economy = v.map((x) => Number(String(x.prices || '').match(/Economy \$(\d+)/)?.[1])).filter(Boolean).sort((a, b) => a - b);

  // one bar per day from the first price check to the last, empty days included
  const perDay = new Map();
  for (const x of v) {
    const d = isoDate(x.checkDate);
    if (d) perDay.set(d, (perDay.get(d) || 0) + 1);
  }
  const days = [];
  const sorted = [...perDay.keys()].sort();
  if (sorted.length) {
    for (let d = new Date(sorted[0]); isoDate(d) <= sorted.at(-1); d = new Date(d.getTime() + 86400000)) days.push({ date: isoDate(d), count: perDay.get(isoDate(d)) || 0 });
  }

  const hours = Array(24).fill(0);
  for (const x of v) {
    const h = Number(String(x.checkTime || '').match(/^(\d{1,2}):/)?.[1]);
    if (h >= 0 && h < 24) hours[h] += 1;
  }

  const lead = LEAD.map((label) => ({ label, count: 0 }));
  for (const x of v) {
    if (!x.checkDate || !x.rideDate) continue;
    const days = Math.round((new Date(x.rideDate) - new Date(x.checkDate)) / 86400000);
    if (days >= 0) lead[leadBucket(days)].count += 1;
  }

  return {
    total: v.length,
    booked,
    withPhone: v.filter((x) => x.phone).length,
    withEmail: v.filter((x) => x.email).length,
    medianEconomy: economy.length ? economy[Math.floor(economy.length / 2)] : null,
    days,
    hours,
    pickups: top(v.map((x) => placeName(x.pickup))),
    dropoffs: top(v.map((x) => placeName(x.dropoff))),
    // the airport a ride starts or ends at (a ride between two airports counts for the pickup one)
    airports: top(v.map((x) => [placeName(x.pickup), placeName(x.dropoff)].find((p) => AIRPORTS.some(([, name]) => name === p)) || 'No airport')),
    trips: top(v.map((x) => tripName(x.trip))),
    cars: top(v.map((x) => x.carPicked || 'None picked')),
    lead,
  };
}
