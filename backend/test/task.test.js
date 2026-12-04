const test = require('node:test');
const assert = require('node:assert/strict');
const Task = require('../src/models/Task');

test('Task model creates a valid task with completed=false by default', () => {
  const task = new Task({ title: 'Learn Docker & CI/CD' });
  const err = task.validateSync();

  assert.equal(err, undefined);
  assert.equal(task.title, 'Learn Docker & CI/CD');
  assert.equal(task.completed, false);
});

test('Task model rejects an empty title', () => {
  const task = new Task({ title: '' });
  const err = task.validateSync();

  assert.ok(err, 'Expected validation error for empty title');
  assert.ok(err.errors.title);
});
