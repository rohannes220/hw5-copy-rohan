import jwt from 'jsonwebtoken';
import { jest } from '@jest/globals';
import { requireAuth, requireRole } from '../../src/middleware/auth.js';
import { signAccessToken } from '../../src/utils/jwt.js';

const USER_ID = '64b7f0c2a1b2c3d4e5f60718';

function run(middleware, headers = {}, user) {
  const req = { headers, user };
  const next = jest.fn();
  middleware(req, {}, next);
  return { req, next };
}

function expectError(next, statusCode) {
  expect(next).toHaveBeenCalledTimes(1);
  expect(next.mock.calls[0][0]).toMatchObject({ statusCode });
}

describe('requireAuth', () => {
  it('sets req.user from a valid Bearer token', () => {
    const token = signAccessToken({ sub: USER_ID, role: 'mechanic' });

    const { req, next } = run(requireAuth, { authorization: `Bearer ${token}` });

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({ id: USER_ID, role: 'mechanic' });
  });

  it.each([
    ['no header', {}],
    ['a non-Bearer scheme', { authorization: 'Basic abc' }],
    ['an empty Bearer token', { authorization: 'Bearer ' }],
    ['a garbage token', { authorization: 'Bearer not.a.token' }],
    [
      'a token signed with another secret',
      { authorization: `Bearer ${jwt.sign({ role: 'mechanic' }, 'other', { subject: USER_ID })}` },
    ],
    [
      'an expired token',
      {
        authorization: `Bearer ${jwt.sign({ role: 'mechanic' }, process.env.JWT_SECRET, {
          subject: USER_ID,
          expiresIn: -10,
        })}`,
      },
    ],
  ])('rejects %s with a 401', (_label, headers) => {
    const { req, next } = run(requireAuth, headers);

    expectError(next, 401);
    expect(req.user).toBeUndefined();
  });
});

describe('requireRole', () => {
  it('calls next() for the required role', () => {
    const { next } = run(requireRole('mechanic'), {}, { id: USER_ID, role: 'mechanic' });

    expect(next).toHaveBeenCalledWith();
  });

  it('rejects another role with a 403', () => {
    const { next } = run(requireRole('mechanic'), {}, { id: USER_ID, role: 'customer' });

    expectError(next, 403);
  });

  it('rejects a request with no authenticated user with a 401', () => {
    const { next } = run(requireRole('mechanic'), {});

    expectError(next, 401);
  });
});
