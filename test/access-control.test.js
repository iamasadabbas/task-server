const { test, before, beforeEach, after, describe } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET ||= 'test-secret-only-used-by-the-test-suite';
process.env.JWT_EXPIRE ||= '1h';
const TEST_DB = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/task-server-test';

const mongoose = require('mongoose');
require('../config/database'); // sets the global toJSON options
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const generateToken = require('../utils/generateToken');

const api = request(app);
const PASSWORD = 'correct-horse-battery';
let admin, modA, modB, alice, bob, projectA, projectB, taskA;

const makeUser = (name, role) =>
  User.create({ name, email: `${name}@example.com`, password: PASSWORD, role });
const as = (user) => ({ Authorization: `Bearer ${generateToken(user._id)}` });

before(async () => {
  // The suite wipes the database, so refuse to touch anything that is not a test one
  assert.match(new URL(TEST_DB).pathname, /test/, 'MONGODB_TEST_URI must name a test database');
  await mongoose.connect(TEST_DB);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany(), Project.deleteMany(), Task.deleteMany()]);
  [admin, modA, modB, alice, bob] = await Promise.all([
    makeUser('admin', 'admin'),
    makeUser('moda', 'moderator'),
    makeUser('modb', 'moderator'),
    makeUser('alice', 'user'),
    makeUser('bob', 'user'),
  ]);
  projectA = await Project.create({ title: 'A', createdBy: modA._id });
  projectB = await Project.create({ title: 'B', createdBy: modB._id });
  taskA = await Task.create({ title: 'Task A', projectId: projectA._id, assignedTo: alice._id });
});

describe('role escalation', () => {
  test('sign-up ignores a role in the request body', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: 'Eve', email: 'eve@example.com', password: PASSWORD, role: 'admin' });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.role, 'user');
    assert.equal((await User.findOne({ email: 'eve@example.com' })).role, 'user');
  });

  test('a user cannot promote themselves', async () => {
    const res = await api
      .put(`/api/users/${alice.id}`)
      .set(as(alice))
      .send({ name: 'Alice B', role: 'admin' });
    assert.equal(res.status, 200);
    const saved = await User.findById(alice.id);
    assert.equal(saved.role, 'user');
    assert.equal(saved.name, 'Alice B');
  });

  test('an admin can change a role', async () => {
    const res = await api.put(`/api/users/${bob.id}`).set(as(admin)).send({ role: 'moderator' });
    assert.equal(res.status, 200);
    assert.equal((await User.findById(bob.id)).role, 'moderator');
  });
});

describe('passwords', () => {
  test('a profile update cannot overwrite the hash with plain text', async () => {
    await api.put(`/api/users/${alice.id}`).set(as(alice)).send({ password: 'plain-text' });
    const saved = await User.findById(alice.id).select('+password');
    assert.match(saved.password, /^\$2[aby]\$/);
    const login = await api
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: PASSWORD });
    assert.equal(login.status, 200);
  });

  test('saving a user without a new password keeps the login working', async () => {
    const user = await User.findById(alice.id).select('+password');
    user.name = 'Renamed';
    await user.save();
    assert.equal(await user.matchPassword(PASSWORD), true);
  });
});

describe('user data', () => {
  test('a user cannot read another account', async () => {
    const res = await api.get(`/api/users/${bob.id}`).set(as(alice));
    assert.equal(res.status, 403);
  });

  test('a user can read their own account', async () => {
    const res = await api.get(`/api/users/${alice.id}`).set(as(alice));
    assert.equal(res.status, 200);
  });

  test('moderators only see the name and email of normal users', async () => {
    const res = await api.get('/api/users').set(as(modA));
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.map((u) => u.name).sort(), ['alice', 'bob']);
    assert.equal(res.body.data[0].role, undefined);
  });

  test('normal users cannot list accounts', async () => {
    assert.equal((await api.get('/api/users').set(as(alice))).status, 403);
  });
});

describe('project ownership', () => {
  test('a moderator cannot edit a task in another moderator\'s project', async () => {
    const res = await api.put(`/api/tasks/${taskA.id}`).set(as(modB)).send({ title: 'Hijacked' });
    assert.equal(res.status, 403);
    assert.equal((await Task.findById(taskA.id)).title, 'Task A');
  });

  test('a moderator cannot change the status of a task in another project', async () => {
    const res = await api
      .patch(`/api/tasks/${taskA.id}/status`)
      .set(as(modB))
      .send({ status: 'resolved' });
    assert.equal(res.status, 403);
  });

  test('the project owner can edit the task', async () => {
    const res = await api.put(`/api/tasks/${taskA.id}`).set(as(modA)).send({ title: 'Renamed' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.title, 'Renamed');
  });

  test('the assignee can change the status and nothing else', async () => {
    const url = `/api/tasks/${taskA.id}`;
    const ok = await api.put(url).set(as(alice)).send({ status: 'in-progress' });
    assert.equal(ok.status, 200);
    const denied = await api.put(url).set(as(alice)).send({ title: 'Mine now' });
    assert.equal(denied.status, 403);
  });

  test('project ownership cannot be reassigned through an update', async () => {
    await api
      .put(`/api/projects/${projectA.id}`)
      .set(as(modA))
      .send({ title: 'A2', createdBy: modB.id });
    const saved = await Project.findById(projectA.id);
    assert.equal(saved.createdBy.toString(), modA.id);
    assert.equal(saved.title, 'A2');
  });

  test('filtering by project works for moderators and never leaks other projects', async () => {
    const second = await Project.create({ title: 'A-2', createdBy: modA._id });
    await Task.create({ title: 'Other', projectId: second._id, assignedTo: bob._id });
    await Task.create({ title: 'Secret', projectId: projectB._id, assignedTo: bob._id });
    const own = await api.get(`/api/tasks?projectId=${second.id}`).set(as(modA));
    assert.deepEqual(own.body.data.map((t) => t.title), ['Other']);
    const foreign = await api.get(`/api/tasks?projectId=${projectB.id}`).set(as(modA));
    assert.equal(foreign.body.data.length, 0);
  });
});

test('requests without a token are rejected', async () => {
  for (const path of ['/api/users', '/api/projects', '/api/tasks', '/api/tickets']) {
    assert.equal((await api.get(path)).status, 401, path);
  }
});
