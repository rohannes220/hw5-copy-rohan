import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { connectTestDb, clearTestDb, closeTestDb } from '../helpers/testDb.js';
import {
  createCustomer,
  createMechanic,
  createVehicle,
  tokenFor,
  vehicleInput,
} from '../helpers/fixtures.js';

const VEHICLES_PATH = '/api/vehicles';

let app;
let mechanicToken;
let customer;
let customerToken;

const vehicles = () => mongoose.connection.collection('vehicles');

beforeAll(async () => {
  await connectTestDb();
  app = createApp();
});
beforeEach(async () => {
  mechanicToken = tokenFor(await createMechanic());
  customer = await createCustomer();
  customerToken = tokenFor(customer);
});
afterEach(clearTestDb);
afterAll(closeTestDb);

function body(overrides = {}) {
  return { ...vehicleInput, owner: customer._id.toString(), ...overrides };
}

function postVehicle(payload, token = mechanicToken) {
  const req = request(app).post(VEHICLES_PATH);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req.send(payload);
}

function patchVehicle(id, payload, token = mechanicToken) {
  const req = request(app).patch(`${VEHICLES_PATH}/${id}`);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req.send(payload);
}

describe('POST /api/vehicles', () => {
  it('returns 201 with the created vehicle linked to the customer', async () => {
    const res = await postVehicle(body());

    expect(res.status).toBe(201);
    expect(res.body.vehicle).toEqual({
      id: expect.any(String),
      make: 'Toyota',
      model: 'Camry',
      year: 2018,
      color: 'Blue',
      state: 'MA',
      licensePlate: 'ABC 123',
      owner: customer._id.toString(),
    });
    expect(await vehicles().countDocuments({ owner: customer._id })).toBe(1);
  });

  it('returns 401 without a token and creates nothing', async () => {
    const res = await postVehicle(body(), null);

    expect(res.status).toBe(401);
    expect(await vehicles().countDocuments()).toBe(0);
  });

  it('returns 401 with an invalid token and creates nothing', async () => {
    const res = await postVehicle(body(), 'not.a.token');

    expect(res.status).toBe(401);
    expect(await vehicles().countDocuments()).toBe(0);
  });

  it('returns 403 with a customer token and creates nothing', async () => {
    const res = await postVehicle(body(), customerToken);

    expect(res.status).toBe(403);
    expect(await vehicles().countDocuments()).toBe(0);
  });

  it('returns 409 for a duplicate state + license plate', async () => {
    await postVehicle(body());

    const res = await postVehicle(body({ state: 'ma', licensePlate: 'abc 123' }));

    expect(res.status).toBe(409);
    expect(await vehicles().countDocuments()).toBe(1);
  });

  it('allows the same plate in another state', async () => {
    await postVehicle(body());

    const res = await postVehicle(body({ state: 'RI' }));

    expect(res.status).toBe(201);
  });

  it.each([
    ['missing make', { make: undefined }],
    ['invalid state', { state: 'ZZ' }],
    ['year before 2005', { year: 2004 }],
    ['unknown owner', { owner: new mongoose.Types.ObjectId().toString() }],
    ['$-operator owner', { owner: { $ne: null } }],
    ['$-operator key', { $where: 'true' }],
  ])('returns 400 for %s and creates nothing', async (_label, overrides) => {
    const res = await postVehicle(body(overrides));

    expect(res.status).toBe(400);
    expect(res.body.error.message).toEqual(expect.any(String));
    expect(await vehicles().countDocuments()).toBe(0);
  });
});

describe('PATCH /api/vehicles/:vehicleId', () => {
  let existing;

  beforeEach(async () => {
    existing = await createVehicle(customer);
  });

  it('returns 200 with the updated vehicle', async () => {
    const res = await patchVehicle(existing._id, { color: 'Red', year: 2020 });

    expect(res.status).toBe(200);
    expect(res.body.vehicle).toMatchObject({
      id: existing._id.toString(),
      color: 'Red',
      year: 2020,
      make: 'Toyota',
      owner: customer._id.toString(),
    });
  });

  it('re-links the vehicle to another customer', async () => {
    const other = await createCustomer({ name: 'Sam Park', email: 'sam.park@example.test' });

    const res = await patchVehicle(existing._id, { owner: other._id.toString() });

    expect(res.status).toBe(200);
    expect(res.body.vehicle.owner).toBe(other._id.toString());
    const stored = await vehicles().findOne({ _id: existing._id });
    expect(stored.owner.toString()).toBe(other._id.toString());
  });

  it('returns 401 without a token and changes nothing', async () => {
    const res = await patchVehicle(existing._id, { color: 'Red' }, null);

    expect(res.status).toBe(401);
    expect((await vehicles().findOne({ _id: existing._id })).color).toBe('Blue');
  });

  it('returns 403 with a customer token, even for their own vehicle, and changes nothing', async () => {
    const res = await patchVehicle(existing._id, { color: 'Red' }, customerToken);

    expect(res.status).toBe(403);
    expect((await vehicles().findOne({ _id: existing._id })).color).toBe('Blue');
  });

  it('returns 409 when the update collides with another state + plate', async () => {
    await createVehicle(customer, { licensePlate: 'TAKEN 1' });

    const res = await patchVehicle(existing._id, { licensePlate: 'taken 1' });

    expect(res.status).toBe(409);
  });

  it('returns 404 for an unknown vehicle', async () => {
    const res = await patchVehicle(new mongoose.Types.ObjectId(), { color: 'Red' });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { message: 'Vehicle not found' } });
  });

  it('returns 400 for a malformed vehicle id', async () => {
    const res = await patchVehicle('not-an-id', { color: 'Red' });

    expect(res.status).toBe(400);
  });

  it.each([
    ['empty body', {}],
    ['unknown field', { vin: '123' }],
    ['$-operator key', { $set: { color: 'Red' } }],
    ['$-operator owner', { owner: { $ne: null } }],
    ['unknown owner', { owner: new mongoose.Types.ObjectId().toString() }],
    ['year after the current year', { year: new Date().getFullYear() + 1 }],
  ])('returns 400 for %s and changes nothing', async (_label, payload) => {
    const res = await patchVehicle(existing._id, payload);

    expect(res.status).toBe(400);
    const stored = await vehicles().findOne({ _id: existing._id });
    expect(stored.color).toBe('Blue');
    expect(stored.owner.toString()).toBe(customer._id.toString());
  });
});
