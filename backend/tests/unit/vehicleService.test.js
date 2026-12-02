import mongoose from 'mongoose';
import { createVehicle, updateVehicle } from '../../src/services/vehicleService.js';
import { connectTestDb, clearTestDb, closeTestDb } from '../helpers/testDb.js';
import {
  createCustomer,
  createVehicle as insertVehicle,
  vehicleInput,
} from '../helpers/fixtures.js';

const CURRENT_YEAR = new Date().getFullYear();

let owner;

beforeAll(connectTestDb);
beforeEach(async () => {
  owner = await createCustomer();
});
afterEach(clearTestDb);
afterAll(closeTestDb);

function inputFor(customer, overrides = {}) {
  return { ...vehicleInput, owner: customer._id.toString(), ...overrides };
}

describe('vehicleService.createVehicle', () => {
  it('creates a vehicle linked to its owner and returns it', async () => {
    const vehicle = await createVehicle(inputFor(owner));

    expect(vehicle).toEqual({
      id: expect.any(String),
      make: 'Toyota',
      model: 'Camry',
      year: 2018,
      color: 'Blue',
      state: 'MA',
      licensePlate: 'ABC 123',
      owner: owner._id.toString(),
    });
    const stored = await mongoose.connection
      .collection('vehicles')
      .findOne({ _id: new mongoose.Types.ObjectId(vehicle.id) });
    expect(stored.owner.toString()).toBe(owner._id.toString());
  });

  it('trims and uppercases state and license plate, keeping inner spaces', async () => {
    const vehicle = await createVehicle(
      inputFor(owner, { state: ' ma ', licensePlate: ' abc 123 ' }),
    );

    expect(vehicle.state).toBe('MA');
    expect(vehicle.licensePlate).toBe('ABC 123');
  });

  it('lets one customer own several vehicles', async () => {
    await createVehicle(inputFor(owner));
    await createVehicle(inputFor(owner, { licensePlate: 'XYZ-789' }));

    const count = await mongoose.connection
      .collection('vehicles')
      .countDocuments({ owner: owner._id });
    expect(count).toBe(2);
  });

  it('rejects a duplicate state + license plate with a 409', async () => {
    await createVehicle(inputFor(owner));

    await expect(createVehicle(inputFor(owner))).rejects.toMatchObject({ statusCode: 409 });
  });

  it('treats case and whitespace variants of a plate as the same plate', async () => {
    await createVehicle(inputFor(owner));

    await expect(
      createVehicle(inputFor(owner, { state: 'ma', licensePlate: '  abc 123' })),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('allows the same plate in a different state', async () => {
    await createVehicle(inputFor(owner));

    const vehicle = await createVehicle(inputFor(owner, { state: 'NH' }));

    expect(vehicle.state).toBe('NH');
  });

  it('rejects an owner that is not an existing customer with a 400', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    await expect(createVehicle({ ...vehicleInput, owner: missingId })).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it.each([
    ['missing make', { make: undefined }],
    ['empty model', { model: '   ' }],
    ['non-string color', { color: 7 }],
    ['missing owner', { owner: undefined }],
    ['malformed owner id', { owner: 'not-an-id' }],
    ['object owner', { owner: { $ne: null } }],
    ['state not a US code', { state: 'ZZ' }],
    ['three-letter state', { state: 'MAS' }],
    ['missing license plate', { licensePlate: undefined }],
    ['non-integer year', { year: 2018.5 }],
    ['string year', { year: '2018' }],
    ['year before 2005', { year: 2004 }],
    ['year after the current year', { year: CURRENT_YEAR + 1 }],
  ])('rejects %s with a 400', async (_label, overrides) => {
    await expect(createVehicle(inputFor(owner, overrides))).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(await mongoose.connection.collection('vehicles').countDocuments()).toBe(0);
  });

  it.each([2005, CURRENT_YEAR])('accepts the boundary year %i', async (year) => {
    const vehicle = await createVehicle(inputFor(owner, { year }));

    expect(vehicle.year).toBe(year);
  });

  it('accepts DC as a state code', async () => {
    const vehicle = await createVehicle(inputFor(owner, { state: 'DC' }));

    expect(vehicle.state).toBe('DC');
  });

  it('rejects unknown fields with a 400', async () => {
    await expect(createVehicle(inputFor(owner, { vin: '123' }))).rejects.toMatchObject({
      statusCode: 400,
    });
  });
});

describe('vehicleService.updateVehicle', () => {
  it('updates only the given fields', async () => {
    const existing = await insertVehicle(owner);

    const vehicle = await updateVehicle(existing._id.toString(), { color: 'Red' });

    expect(vehicle).toMatchObject({
      id: existing._id.toString(),
      color: 'Red',
      make: 'Toyota',
      licensePlate: 'ABC 123',
      owner: owner._id.toString(),
    });
  });

  it('re-links the vehicle to another customer', async () => {
    const existing = await insertVehicle(owner);
    const newOwner = await createCustomer({ name: 'Sam Park', email: 'sam.park@example.test' });

    const vehicle = await updateVehicle(existing._id.toString(), {
      owner: newOwner._id.toString(),
    });

    expect(vehicle.owner).toBe(newOwner._id.toString());
  });

  it('normalizes an updated state and plate', async () => {
    const existing = await insertVehicle(owner);

    const vehicle = await updateVehicle(existing._id.toString(), {
      state: 'ny',
      licensePlate: ' new 1 ',
    });

    expect(vehicle.state).toBe('NY');
    expect(vehicle.licensePlate).toBe('NEW 1');
  });

  it('rejects an update into an existing state + plate with a 409', async () => {
    await createVehicle(inputFor(owner));
    const other = await createVehicle(inputFor(owner, { licensePlate: 'OTHER 1' }));

    await expect(updateVehicle(other.id, { licensePlate: 'abc 123' })).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it('returns 404 for an unknown vehicle', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    await expect(updateVehicle(missingId, { color: 'Red' })).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('returns 400 for a malformed vehicle id', async () => {
    await expect(updateVehicle('not-an-id', { color: 'Red' })).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('rejects an owner that is not an existing customer with a 400', async () => {
    const existing = await insertVehicle(owner);

    await expect(
      updateVehicle(existing._id.toString(), {
        owner: new mongoose.Types.ObjectId().toString(),
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it.each([
    ['empty body', {}],
    ['unknown field', { vin: '123' }],
    ['$-operator key', { $set: { color: 'Red' } }],
    ['invalid year', { year: 1999 }],
    ['invalid state', { state: 'XX' }],
    ['empty make', { make: '' }],
  ])('rejects %s with a 400 and leaves the vehicle unchanged', async (_label, input) => {
    const existing = await insertVehicle(owner);

    await expect(updateVehicle(existing._id.toString(), input)).rejects.toMatchObject({
      statusCode: 400,
    });
    const stored = await mongoose.connection.collection('vehicles').findOne({ _id: existing._id });
    expect(stored.color).toBe('Blue');
    expect(stored.year).toBe(2018);
  });
});
