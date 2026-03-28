/**
 * Task controller unit tests (fully mocked)
 */
process.env.JWT_SECRET = 'testsecretkey1234567890123456789012';
process.env.JWT_REFRESH_SECRET = 'testrefreshsecret123456789012345678';
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://localhost:27017/mock';

jest.mock('../src/config/database', () => jest.fn());

const OWNER_ID = '64a000000000000000000001';
const OTHER_ID = '64a000000000000000000002';
const TASK_ID  = '64a000000000000000000099';

const mockTask = {
  _id: TASK_ID,
  title: 'Sample Task',
  description: 'A test task',
  status: 'todo',
  priority: 'medium',
  owner: OWNER_ID,
  isArchived: false,
  tags: ['api'],
};

jest.mock('../src/models/Task', () => {
  const M = jest.fn().mockImplementation((data) => ({ ...data, save: jest.fn() }));
  M.find = jest.fn();
  M.findById = jest.fn();
  M.findByIdAndUpdate = jest.fn();
  M.findByIdAndDelete = jest.fn();
  M.countDocuments = jest.fn();
  M.create = jest.fn();
  M.aggregate = jest.fn();
  return M;
});

jest.mock('../src/models/User', () => {
  const M = jest.fn();
  M.find = jest.fn();
  M.findById = jest.fn();
  M.findByIdAndUpdate = jest.fn();
  M.countDocuments = jest.fn();
  return M;
});

const Task = require('../src/models/Task');
const { getTasks, getTask, createTask, updateTask, deleteTask, getTaskStats } = require('../src/controllers/taskController');

const makeUser = (role = 'user', id = OWNER_ID) => ({ _id: id, role });
const mockReq = (body = {}, user = makeUser(), params = {}, query = {}) => ({ body, user, params, query });
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};
const next = jest.fn();

beforeEach(() => jest.clearAllMocks());

// ─── createTask ───────────────────────────────────────────────────────────
describe('createTask()', () => {
  it('creates and returns the new task', async () => {
    const created = { ...mockTask, populate: jest.fn().mockResolvedValue({ ...mockTask }) };
    Task.create.mockResolvedValue(created);
    const res = mockRes();
    await createTask(mockReq({ title: 'Sample Task' }), res, next);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json.mock.calls[0][0].success).toBe(true);
  });

  it('calls next(error) on DB failure', async () => {
    Task.create.mockRejectedValue(new Error('write error'));
    const res = mockRes();
    await createTask(mockReq({ title: 'Task' }), res, next);
    expect(next).toHaveBeenCalled();
  });
});

// ─── getTask ──────────────────────────────────────────────────────────────
describe('getTask()', () => {
  it('returns 404 when task not found', async () => {
    Task.findById.mockReturnValue({ populate: jest.fn().mockResolvedValue(null) });
    const res = mockRes();
    await getTask(mockReq({}, makeUser(), { id: TASK_ID }), res, next);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('returns 403 when user is not the owner', async () => {
    const task = { ...mockTask, owner: { _id: OTHER_ID, toString: () => OTHER_ID } };
    Task.findById.mockReturnValue({ populate: jest.fn().mockResolvedValue(task) });
    const res = mockRes();
    await getTask(mockReq({}, makeUser('user', OWNER_ID), { id: TASK_ID }), res, next);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('returns task to owner', async () => {
    const task = { ...mockTask, owner: { _id: OWNER_ID, toString: () => OWNER_ID } };
    Task.findById.mockReturnValue({ populate: jest.fn().mockResolvedValue(task) });
    const res = mockRes();
    await getTask(mockReq({}, makeUser('user', OWNER_ID), { id: TASK_ID }), res, next);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('admin can see any task', async () => {
    const task = { ...mockTask, owner: { _id: OTHER_ID, toString: () => OTHER_ID } };
    Task.findById.mockReturnValue({ populate: jest.fn().mockResolvedValue(task) });
    const res = mockRes();
    await getTask(mockReq({}, makeUser('admin', OWNER_ID), { id: TASK_ID }), res, next);
    expect(res.status).toHaveBeenCalledWith(200);
  });
});

// ─── updateTask ───────────────────────────────────────────────────────────
describe('updateTask()', () => {
  it('returns 404 when task not found', async () => {
    Task.findById.mockResolvedValue(null);
    const res = mockRes();
    await updateTask(mockReq({ title: 'New' }, makeUser(), { id: TASK_ID }), res, next);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('returns 403 when non-owner tries to update', async () => {
    const task = { ...mockTask, owner: { toString: () => OTHER_ID } };
    Task.findById.mockResolvedValue(task);
    const res = mockRes();
    await updateTask(mockReq({ title: 'X' }, makeUser('user', OWNER_ID), { id: TASK_ID }), res, next);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('updates and returns the task', async () => {
    const task = { ...mockTask, owner: { toString: () => OWNER_ID } };
    const updated = { ...mockTask, title: 'Updated', owner: { _id: OWNER_ID } };
    Task.findById.mockResolvedValue(task);
    Task.findByIdAndUpdate.mockReturnValue({ populate: jest.fn().mockResolvedValue(updated) });
    const res = mockRes();
    await updateTask(mockReq({ title: 'Updated' }, makeUser('user', OWNER_ID), { id: TASK_ID }), res, next);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json.mock.calls[0][0].data.task.title).toBe('Updated');
  });
});

// ─── deleteTask ───────────────────────────────────────────────────────────
describe('deleteTask()', () => {
  it('returns 404 when task not found', async () => {
    Task.findById.mockResolvedValue(null);
    const res = mockRes();
    await deleteTask(mockReq({}, makeUser(), { id: TASK_ID }), res, next);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('returns 403 when user is not the owner', async () => {
    const task = { ...mockTask, owner: { toString: () => OTHER_ID } };
    Task.findById.mockResolvedValue(task);
    const res = mockRes();
    await deleteTask(mockReq({}, makeUser('user', OWNER_ID), { id: TASK_ID }), res, next);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('deletes the task and returns 200', async () => {
    const task = { ...mockTask, owner: { toString: () => OWNER_ID } };
    Task.findById.mockResolvedValue(task);
    Task.findByIdAndDelete.mockResolvedValue({});
    const res = mockRes();
    await deleteTask(mockReq({}, makeUser('user', OWNER_ID), { id: TASK_ID }), res, next);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(Task.findByIdAndDelete).toHaveBeenCalledWith(TASK_ID);
  });

  it('admin can delete any task', async () => {
    const task = { ...mockTask, owner: { toString: () => OTHER_ID } };
    Task.findById.mockResolvedValue(task);
    Task.findByIdAndDelete.mockResolvedValue({});
    const res = mockRes();
    await deleteTask(mockReq({}, makeUser('admin', OWNER_ID), { id: TASK_ID }), res, next);
    expect(res.status).toHaveBeenCalledWith(200);
  });
});

// ─── getTaskStats ─────────────────────────────────────────────────────────
describe('getTaskStats()', () => {
  it('returns stats for the user', async () => {
    Task.aggregate.mockResolvedValue([{ total: 5, todo: 2, inProgress: 1, done: 2, high: 1, medium: 3, low: 1 }]);
    const res = mockRes();
    await getTaskStats(mockReq({}, makeUser()), res, next);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json.mock.calls[0][0].data.stats.total).toBe(5);
  });

  it('returns zero-object when no tasks exist', async () => {
    Task.aggregate.mockResolvedValue([]);
    const res = mockRes();
    await getTaskStats(mockReq({}, makeUser()), res, next);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json.mock.calls[0][0].data.stats.total).toBe(0);
  });
});

// ─── RBAC middleware integration check ───────────────────────────────────
describe('RBAC - authorize middleware', () => {
  const { authorize } = require('../src/middleware/auth');

  it('calls next() when role matches', () => {
    const req = { user: { role: 'admin' } };
    const res = mockRes();
    const n = jest.fn();
    authorize('admin')(req, res, n);
    expect(n).toHaveBeenCalled();
  });

  it('returns 403 when role does not match', () => {
    const req = { user: { role: 'user' } };
    const res = mockRes();
    const n = jest.fn();
    authorize('admin')(req, res, n);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(n).not.toHaveBeenCalled();
  });
});
