import mongoose from 'mongoose';

const stripeEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    type: {
      type: String,
      required: true,
      trim: true
    },
    processedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: false }
);

export const StripeEvent = mongoose.model('StripeEvent', stripeEventSchema);
export default StripeEvent;
