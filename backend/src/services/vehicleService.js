import { Customer } from '../models/Customer.js';
import { Vehicle } from '../models/Vehicle.js';
import { AppError } from '../utils/AppError.js';

// 50 states plus DC.
const US_STATE_CODES = new Set(
  (
    'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH ' +
    'NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'
  ).split(' '),
);
const MIN_YEAR = 2005;
const FIELDS = ['make', 'model', 'year', 'color', 'state', 'licensePlate', 'owner'];
const OBJECT_ID = /^[0-9a-f]{24}$/i;

function badRequest(message) {
  return new AppError(message, 400);
}

function nonEmptyString(field, value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest(`${field} is required and must be a non-empty string`);
  }
  return value.trim();
}

const parsers = {
  make: (value) => nonEmptyString('make', value),
  model: (value) => nonEmptyString('model', value),
  color: (value) => nonEmptyString('color', value),
  licensePlate: (value) => nonEmptyString('licensePlate', value).toUpperCase(),
  state: (value) => {
    const state = nonEmptyString('state', value).toUpperCase();
    if (!US_STATE_CODES.has(state)) {
      throw badRequest('state must be a US state code');
    }
    return state;
  },
  year: (value) => {
    const maxYear = new Date().getFullYear();
    if (!Number.isInteger(value) || value < MIN_YEAR || value > maxYear) {
      throw badRequest(`year must be an integer from ${MIN_YEAR} to ${maxYear}`);
    }
    return value;
  },
  owner: (value) => {
    if (typeof value !== 'string' || !OBJECT_ID.test(value)) {
      throw badRequest('owner must be a customer id');
    }
    return value;
  },
};

// Builds the vehicle fields from a request body. Only known keys are accepted, so
// `$`-prefixed keys and other unexpected input are rejected before any query.
// On create every field is required; on update any non-empty subset is allowed.
function parseVehicleInput(body, { partial }) {
  const source = body !== null && typeof body === 'object' ? body : {};
  const unknown = Object.keys(source).find((key) => !FIELDS.includes(key));
  if (unknown !== undefined) {
    throw badRequest(`Unknown field: ${unknown}`);
  }

  const fields = partial ? Object.keys(source) : FIELDS;
  if (fields.length === 0) {
    throw badRequest('At least one vehicle field is required');
  }

  const result = {};
  for (const field of fields) {
    result[field] = parsers[field](source[field]);
  }
  return result;
}

async function assertCustomerExists(customerId) {
  if (!(await Customer.exists({ _id: customerId }))) {
    throw badRequest('owner must be an existing customer');
  }
}

// Runs a write, turning a state + licensePlate unique-index violation into a 409.
async function withUniquePlate(write) {
  // Make sure the unique index exists before writing, or duplicates could slip in.
  await Vehicle.init();
  try {
    return await write();
  } catch (err) {
    if (err?.code === 11000) {
      throw new AppError(
        'A vehicle with this license plate is already registered in this state',
        409,
      );
    }
    throw err;
  }
}

function toVehicle(doc) {
  return {
    id: doc._id.toString(),
    make: doc.make,
    model: doc.model,
    year: doc.year,
    color: doc.color,
    state: doc.state,
    licensePlate: doc.licensePlate,
    owner: doc.owner.toString(),
  };
}

export async function createVehicle(body) {
  const fields = parseVehicleInput(body, { partial: false });
  await assertCustomerExists(fields.owner);

  const vehicle = await withUniquePlate(() => Vehicle.create(fields));
  return toVehicle(vehicle);
}

export async function updateVehicle(vehicleId, body) {
  if (typeof vehicleId !== 'string' || !OBJECT_ID.test(vehicleId)) {
    throw badRequest('Invalid vehicle id');
  }
  const fields = parseVehicleInput(body, { partial: true });
  if (fields.owner !== undefined) {
    await assertCustomerExists(fields.owner);
  }

  const vehicle = await withUniquePlate(() =>
    Vehicle.findByIdAndUpdate(
      vehicleId,
      { $set: fields },
      { returnDocument: 'after', runValidators: true },
    ),
  );
  if (!vehicle) {
    throw new AppError('Vehicle not found', 404);
  }
  return toVehicle(vehicle);
}
