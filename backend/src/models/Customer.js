import mongoose from 'mongoose';

// Vehicles and repairs reference the customer (Vehicle.owner, Repair.customer); no arrays here.
const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // Login identifier and contact information.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['customer'], default: 'customer', immutable: true },
  },
  { timestamps: true },
);

export const Customer = mongoose.model('Customer', customerSchema);
