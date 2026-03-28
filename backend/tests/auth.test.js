/**
 * Auth controller unit tests (fully mocked — no MongoDB binary needed)
 */
process.env.JWT_SECRET = 'testsecretkey1234567890123456789012';
process.env.JWT_REFRESH_SECRET = 'testrefreshsecret123456789012345678';
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://localhost:27017/mock';

jest.mock('../src/config/database', () => jest.fn());

const jwt = require('jsonwebtoken');

const mockUser = {
  _id: '64a000000000000000000001',
  name: 'Test User',
  email: 'test@example.com',
  role: 'user',
  isActive: true,
  refreshTokens: [],
  comparePassword: jest.fn(),
  passwordChangedAfter: jest.fn().mockReturnValue(false),
  save: jest.fn(),
};

jest.mock('../src/models/User', () => {
  const M = jest.fn().mockImplementation((data) => ({ ...data, save: jest.fn() }));
  M.findOne = jest.fn();
  M.findById = jest.fn();
  M.findByIdAndUpdate = jest.fn();
  M.create = jest.fn();
  return M;
});

const User = require('../src/models/User');
const { register, login, getMe } = require('../src/controllers/authController');

const mockReq = (body = {}, user = null) => ({ body, user });
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};
const next = jest.fn();

beforeEach(() => jest.clearAllMocks());

// ─── register ─────────────────────────────────────────────────────────────
describe('register()', () => {
  it('returns 409 when email already registered', async () => {
    User.findOne.mockResolvedValue(mockUser);
    const res = mockRes();
    await register(mockReq({ name: 'A', email: 'test@example.com', password: 'Pw123456' }), res, next);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json.mock.calls[0][0].success).toBe(false);
  });

  it('creates user and returns access + refresh tokens', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({ ...mockUser });
    User.findByIdAndUpdate.mockResolvedValue({});
    const res = mockRes();
    await register(mockReq({ name: 'Test User', email: 'new@example.com', password: 'Password123' }), res, next);
    expect(res.status).toHaveBeenCalledWith(201);
    const { data } = res.json.mock.calls[0][0];
    expect(data.accessToken).toBeDefined();
    expect(data.refreshToken).toBeDefined();
    expect(data.user.password).toBeUndefined();
  });

  it('calls next(error) on unexpected DB failure', async () => {
    User.findOne.mockRejectedValue(new Error('DB down'));
    const res = mockRes();
    await register(mockReq({ name: 'X', email: 'x@x.com', password: 'Pw123456' }), res, next);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });
});

// ─── login ────────────────────────────────────────────────────────────────
describe('login()', () => {
  it('returns 401 for unknown email', async () => {
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
    const res = mockRes();
    await login(mockReq({ email: 'ghost@x.com', password: 'Pw123456' }), res, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('returns 401 for wrong password', async () => {
    const u = { ...mockUser, comparePassword: jest.fn().mockResolvedValue(false) };
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(u) });
    const res = mockRes();
    await login(mockReq({ email: 'test@example.com', password: 'WrongPw1' }), res, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('returns 403 for deactivated account', async () => {
    const u = { ...mockUser, isActive: false, comparePassword: jest.fn().mockResolvedValue(true) };
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(u) });
    const res = mockRes();
    await login(mockReq({ email: 'test@example.com', password: 'Password123' }), res, next);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('returns 200 with tokens on success', async () => {
    const u = { ...mockUser, comparePassword: jest.fn().mockResolvedValue(true) };
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(u) });
    User.findByIdAndUpdate.mockResolvedValue({});
    const res = mockRes();
    await login(mockReq({ email: 'test@example.com', password: 'Password123' }), res, next);
    expect(res.status).toHaveBeenCalledWith(200);
    const { data } = res.json.mock.calls[0][0];
    expect(data.accessToken).toBeDefined();
    expect(data.user.email).toBe('test@example.com');
  });
});

// ─── getMe ────────────────────────────────────────────────────────────────
describe('getMe()', () => {
  it('returns the current user profile', async () => {
    User.findById.mockResolvedValue(mockUser);
    const res = mockRes();
    await getMe(mockReq({}, mockUser), res, next);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json.mock.calls[0][0].data.user.email).toBe('test@example.com');
  });
});

// ─── JWT tokens ───────────────────────────────────────────────────────────
describe('JWT token behaviour', () => {
  it('embeds user id in access token payload', () => {
    const token = jwt.sign({ id: mockUser._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    expect(decoded.id).toBe(mockUser._id);
  });

  it('throws on expired token', () => {
    const token = jwt.sign({ id: mockUser._id }, process.env.JWT_SECRET, { expiresIn: '-1s' });
    expect(() => jwt.verify(token, process.env.JWT_SECRET)).toThrow('jwt expired');
  });

  it('throws on tampered token', () => {
    const token = jwt.sign({ id: mockUser._id }, process.env.JWT_SECRET) + 'x';
    expect(() => jwt.verify(token, process.env.JWT_SECRET)).toThrow();
  });
});
