import mongoose from 'mongoose';

// The service validates and normalizes input; the schema backs it up.
const vehicleSchema = new mongoose.Schema(
  {
    make: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    year: { type: Number, required: true },
    color: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true, uppercase: true },
    licensePlate: { type: String, required: true, trim: true, uppercase: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  },
  { timestamps: true },
);

// A license plate is unique within its state.
vehicleSchema.index({ state: 1, licensePlate: 1 }, { unique: true });

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
