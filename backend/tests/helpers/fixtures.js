import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { signAccessToken } from '../../src/utils/jwt.js';

// Low cost factor keeps tests fast; production cost is set in the service.
const TEST_BCRYPT_ROUNDS = 4;

export const mechanicCredentials = {
  email: 'alex.rivera@autotrack.test',
  password: 'correct-horse-battery',
};

// Inserts directly into the collection so fixtures don't depend on the model under test.
export async function createMechanic(overrides = {}) {
  const { password = mechanicCredentials.password, ...fields } = overrides;
  const doc = {
    name: 'Alex Rivera',
    position: 'Lead Technician',
    email: mechanicCredentials.email,
    passwordHash: await bcrypt.hash(password, TEST_BCRYPT_ROUNDS),
    role: 'mechanic',
    assignedRepairs: [],
    ...fields,
  };
  const { insertedId } = await mongoose.connection.collection('mechanics').insertOne(doc);
  return { ...doc, _id: insertedId };
}

export const customerCredentials = {
  email: 'jordan.lee@example.test',
  password: 'customer-secret-pass',
};

// Customers are created by mechanics (US-03); tests insert them directly.
export async function createCustomer(overrides = {}) {
  const { password = customerCredentials.password, ...fields } = overrides;
  const doc = {
    name: 'Jordan Lee',
    email: customerCredentials.email,
    passwordHash: await bcrypt.hash(password, TEST_BCRYPT_ROUNDS),
    role: 'customer',
    ...fields,
  };
  const { insertedId } = await mongoose.connection.collection('customers').insertOne(doc);
  return { ...doc, _id: insertedId };
}

// Signs a token for a fixture document, as the login services would.
export function tokenFor(doc) {
  return signAccessToken({ sub: doc._id.toString(), role: doc.role });
}

// Valid request body for creating a vehicle; callers add `owner`.
export const vehicleInput = {
  make: 'Toyota',
  model: 'Camry',
  year: 2018,
  color: 'Blue',
  state: 'MA',
  licensePlate: 'ABC 123',
};

// Inserts directly into the collection so fixtures don't depend on the model under test.
export async function createVehicle(owner, overrides = {}) {
  const doc = { ...vehicleInput, owner: owner._id, ...overrides };
  const { insertedId } = await mongoose.connection.collection('vehicles').insertOne(doc);
  return { ...doc, _id: insertedId };
}
