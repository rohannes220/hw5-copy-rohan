import bcrypt from 'bcrypt';
import { Customer } from '../models/Customer.js';
import { Mechanic } from '../models/Mechanic.js';
import { AppError } from '../utils/AppError.js';
import { signAccessToken } from '../utils/jwt.js';

// One message for unknown email and wrong password, so responses don't reveal which emails exist.
const INVALID_CREDENTIALS = 'Invalid email or password';

// Looks up an account by email in the given model and verifies the password.
// Returns the account document and a signed token for its id and role.
async function authenticate(Model, { email, password }) {
  const account = await Model.findOne({ email: email.trim().toLowerCase() }).select(
    '+passwordHash',
  );

  const passwordMatches = account && (await bcrypt.compare(password, account.passwordHash));
  if (!passwordMatches) {
    throw new AppError(INVALID_CREDENTIALS, 401);
  }

  const id = account._id.toString();
  const token = signAccessToken({ sub: id, role: account.role });
  return { account, id, token };
}

export async function loginMechanic(credentials) {
  const { account, id, token } = await authenticate(Mechanic, credentials);
  return {
    token,
    mechanic: { id, name: account.name, position: account.position },
  };
}

export async function loginCustomer(credentials) {
  const { account, id, token } = await authenticate(Customer, credentials);
  return {
    token,
    customer: { id, name: account.name },
  };
}
