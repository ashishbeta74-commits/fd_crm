// Every BMC Price Checks chart bar must filter the table to exactly its count (chartFilter matches priceCheckInsights).
// Usage (from server/):  node --env-file=.env scripts/price-check-charts-check.js
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { SheetRow } from '../src/models/SheetRow.js';
import { chartFilter, placeName, priceCheckInsights } from '../src/services/priceCheckInsights.js';

assert.equal(placeName('LaGuardia Airport · 94-00 Grand Central Pkwy'), 'LaGuardia (LGA)');
assert.equal(placeName('JFK Terminal 5, JFK International Airport, NY 11430, USA'), 'JFK');
assert.equal(placeName('Omni Berkshire Place · 21 E 52nd St'), 'Omni Berkshire Place');

await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
const base = { workspace: 'pricechecks' };
const r = priceCheckInsights(await SheetRow.find(base).select('values').lean());
const bars = [
  ...r.days.map((d) => [`day:${d.date}`, d.count]),
  ...r.hours.map((n, h) => [`hour:${h}`, n]),
  ...['pickups', 'dropoffs', 'airports', 'trips', 'cars', 'lead'].flatMap((k) => r[k].map((b) => [`${{ pickups: 'pickup', dropoffs: 'dropoff', airports: 'airport', trips: 'trip', cars: 'car', lead: 'lead' }[k]}:${b.label}`, b.count])),
  ['booked:yes', r.booked],
  ['phone:yes', r.withPhone],
  ['email:yes', r.withEmail],
];
let bad = 0;
for (const [spec, count] of bars) {
  const n = await SheetRow.countDocuments({ $and: [base, chartFilter(spec)] });
  if (n !== count) (bad += 1), console.log(`MISMATCH ${spec}: bar ${count}, filter ${n}`);
}
console.log(`${bars.length} bars checked, ${bad} mismatched`);
await mongoose.disconnect();
process.exit(bad ? 1 : 0);
