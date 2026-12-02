import jwt from 'jsonwebtoken';
import { loginCustomer } from '../../src/services/authService.js';
import { connectTestDb, clearTestDb, closeTestDb } from '../helpers/testDb.js';
import {
  createCustomer,
  createMechanic,
  customerCredentials,
  mechanicCredentials,
} from '../helpers/fixtures.js';

const INVALID_CREDENTIALS = { statusCode: 401, message: 'Invalid email or password' };

beforeAll(connectTestDb);
afterEach(clearTestDb);
afterAll(closeTestDb);

describe('authService.loginCustomer', () => {
  it('returns a JWT carrying the customer id and customer role for valid credentials', async () => {
    const customer = await createCustomer();

    const { token } = await loginCustomer(customerCredentials);

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    expect(payload.sub).toBe(customer._id.toString());
    expect(payload.role).toBe('customer');
  });

  it('returns the customer profile without the password hash', async () => {
    const customer = await createCustomer();

    const result = await loginCustomer(customerCredentials);

    expect(result.customer).toEqual({ id: customer._id.toString(), name: customer.name });
  });

  it('rejects a wrong password with a 401', async () => {
    await createCustomer();

    await expect(
      loginCustomer({ email: customerCredentials.email, password: 'wrong-password' }),
    ).rejects.toMatchObject(INVALID_CREDENTIALS);
  });

  it('rejects an unknown email with the same 401 as a wrong password', async () => {
    await createCustomer();

    await expect(
      loginCustomer({ email: 'nobody@example.test', password: customerCredentials.password }),
    ).rejects.toMatchObject(INVALID_CREDENTIALS);
  });

  it("rejects a mechanic's credentials with the same 401", async () => {
    await createCustomer();
    await createMechanic();

    await expect(loginCustomer(mechanicCredentials)).rejects.toMatchObject(INVALID_CREDENTIALS);
  });
});
