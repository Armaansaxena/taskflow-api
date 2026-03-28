const Task = require('../models/Task');
const { successResponse, createdResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');
const logger = require('../utils/logger');

/**
 * @route   GET /api/v1/tasks
 * @desc    Get all tasks (admin: all, user: own)
 * @access  Private
 */
const getTasks = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status, priority, search, sortBy = 'createdAt', order = 'desc' } = req.query;

    const filter = { isArchived: false };

    // Users only see their own tasks
    if (req.user.role !== 'admin') {
      filter.owner = req.user._id;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;
    const sortOrder = order === 'asc' ? 1 : -1;

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate('owner', 'name email')
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(parseInt(limit)),
      Task.countDocuments(filter),
    ]);

    return paginatedResponse(res, tasks, page, limit, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/v1/tasks/:id
 * @desc    Get single task
 * @access  Private
 */
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).populate('owner', 'name email');

    if (!task) return errorResponse(res, 'Task not found', 404);

    // Non-admin can only view own tasks
    if (req.user.role !== 'admin' && task.owner._id.toString() !== req.user._id.toString()) {
      return errorResponse(res, 'Access denied', 403);
    }

    return successResponse(res, { task });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/v1/tasks
 * @desc    Create a task
 * @access  Private
 */
const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate, tags } = req.body;

    const task = await Task.create({
      title,
      description,
      status,
      priority,
      dueDate,
      tags,
      owner: req.user._id,
    });

    await task.populate('owner', 'name email');

    logger.info(`Task created: "${title}" by user ${req.user._id}`);

    return createdResponse(res, { task }, 'Task created successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/v1/tasks/:id
 * @desc    Update a task
 * @access  Private
 */
const updateTask = async (req, res, next) => {
  try {
    let task = await Task.findById(req.params.id);
    if (!task) return errorResponse(res, 'Task not found', 404);

    // Non-admin can only update own tasks
    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 'Access denied', 403);
    }

    // Prevent owner change by non-admin
    if (req.body.owner && req.user.role !== 'admin') {
      delete req.body.owner;
    }

    task = await Task.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate('owner', 'name email');

    return successResponse(res, { task }, 'Task updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/v1/tasks/:id
 * @desc    Delete a task
 * @access  Private
 */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return errorResponse(res, 'Task not found', 404);

    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 'Access denied', 403);
    }

    await Task.findByIdAndDelete(req.params.id);

    logger.info(`Task deleted: ${req.params.id} by user ${req.user._id}`);

    return successResponse(res, null, 'Task deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/v1/tasks/stats
 * @desc    Get task statistics
 * @access  Private
 */
const getTaskStats = async (req, res, next) => {
  try {
    const matchFilter = req.user.role === 'admin'
      ? { isArchived: false }
      : { owner: req.user._id, isArchived: false };

    const stats = await Task.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          todo: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] } },
          done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
          high: { $sum: { $cond: [{ $eq: ['$priority', 'high'] }, 1, 0] } },
          medium: { $sum: { $cond: [{ $eq: ['$priority', 'medium'] }, 1, 0] } },
          low: { $sum: { $cond: [{ $eq: ['$priority', 'low'] }, 1, 0] } },
        },
      },
    ]);

    return successResponse(res, { stats: stats[0] || { total: 0, todo: 0, inProgress: 0, done: 0 } });
  } catch (error) {
    next(error);
  }
};

// Admin only: get all users
const getAllUsers = async (req, res, next) => {
  try {
    const User = require('../models/User');
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find().sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(),
    ]);

    return paginatedResponse(res, users, page, limit, total, 'Users retrieved');
  } catch (error) {
    next(error);
  }
};

// Admin only: toggle user status
const toggleUserStatus = async (req, res, next) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, 'User not found', 404);
    if (user._id.toString() === req.user._id.toString()) {
      return errorResponse(res, 'Cannot deactivate your own account', 400);
    }
    user.isActive = !user.isActive;
    await user.save();
    return successResponse(res, { user }, `User ${user.isActive ? 'activated' : 'deactivated'}`);
  } catch (error) {
    next(error);
  }
};

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask, getTaskStats, getAllUsers, toggleUserStatus };
