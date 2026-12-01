import mongoose from 'mongoose';

const { Schema, model } = mongoose;

/** Last 10 digits of a phone number, so "+1 (212) 555-0100" and "2125550100" match. '' when it has fewer. */
// ponytail: last-10 matching assumes US/Canada numbers; switch to E.164 parsing if overseas numbers collide.
export const phoneKey = (v) => {
  const d = String(v || '').replace(/\D/g, '');
  return d.length >= 10 ? d.slice(-10) : '';
};

// A recorded call pulled from RingCentral, Zoom Phone or Vonage Business. The audio stays with the
// provider; the CRM streams it on demand (routes/calls.js). Shown on every profile whose phone is in `numbers`.
const CallSchema = new Schema(
  {
    provider: { type: String, enum: ['ringcentral', 'zoom', 'vonage'], required: true },
    providerId: { type: String, required: true },
    startedAt: { type: Date, required: true },
    duration: { type: Number, default: 0 }, // seconds
    direction: { type: String, default: '' }, // inbound | outbound
    from: { type: String, default: '' },
    to: { type: String, default: '' },
    agent: { type: String, default: '' }, // the team member's name / extension on the provider
    result: { type: String, default: '' }, // RingCentral's outcome: Accepted, Missed, Voicemail, ...
    numbers: { type: [String], index: true }, // phoneKey(from), phoneKey(to)
    audio: { type: String, default: '' }, // the provider's download URL (needs the provider token); '' = not recorded
  },
  { timestamps: true },
);
CallSchema.index({ provider: 1, providerId: 1 }, { unique: true });

export const Call = model('Call', CallSchema);
