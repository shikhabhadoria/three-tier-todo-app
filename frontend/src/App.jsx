import { useEffect, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || '';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function fetchHealth() {
    try {
      const res = await fetch(`${API_BASE}/api/health`);
      const data = await res.json();
      setHealth(data);
    } catch {
      setHealth({ status: 'offline', database: 'unreachable' });
    }
  }

  async function fetchTasks() {
    try {
      setError('');
      console.log("hello");
      const res = await fetch(`${API_BASE}/api/tasks`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      setError(`Could not reach backend API: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchHealth();
    fetchTasks();
  }, []);

  async function handleAddTask(e) {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim() }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      const created = await res.json();
      setTasks((prev) => [created, ...prev]);
      setTitle('');
    } catch (err) {
      setError(`Failed to add task: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(task) {
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/tasks/${task._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !task.completed }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = await res.json();
      setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
    } catch (err) {
      setError(`Failed to update task: ${err.message}`);
    }
  }

  async function handleDelete(id) {
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/tasks/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setTasks((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      setError(`Failed to delete task: ${err.message}`);
    }
  }

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="page">
      <div className="card">
        <header className="header">
          <div>
            <h1>Three-Tier Task Manager</h1>
            <p className="subtitle">React + Nginx &rarr; Node.js + Express &rarr; MongoDB</p>
          </div>
          <div className={`badge ${health?.status === 'ok' ? 'badge-ok' : 'badge-err'}`}>
            <span className="dot" />
            <span>
              {health?.status === 'ok'
                ? `DB: ${health.database}`
                : 'API / DB Offline'}
            </span>
          </div>
        </header>

        {health?.hostname && (
          <div className="meta-bar">
            <span>Backend Container: <code>{health.hostname}</code></span>
            <span>Env: <code>{health.environment}</code></span>
            <button type="button" className="link-btn" onClick={() => { fetchHealth(); fetchTasks(); }}>
              Refresh
            </button>
          </div>
        )}

        <form className="task-form" onSubmit={handleAddTask}>
          <input
            type="text"
            placeholder="Add a new task (saved in MongoDB)..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            disabled={submitting}
          />
          <button type="submit" disabled={submitting || !title.trim()}>
            {submitting ? 'Adding...' : 'Add Task'}
          </button>
        </form>

        {error && <div className="error-box">{error}</div>}

        <div className="stats">
          <span>Total: <strong>{tasks.length}</strong></span>
          <span>Completed: <strong>{completedCount}</strong></span>
          <span>Remaining: <strong>{tasks.length - completedCount}</strong></span>
        </div>

        {loading ? (
          <p className="empty">Loading tasks from MongoDB...</p>
        ) : tasks.length === 0 ? (
          <p className="empty">No tasks yet. Add one above to test MongoDB persistence!</p>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <li key={task._id} className={`task-item ${task.completed ? 'done' : ''}`}>
                <label className="task-label">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => handleToggle(task)}
                  />
                  <span>{task.title}</span>
                </label>
                <button
                  type="button"
                  className="delete-btn"
                  onClick={() => handleDelete(task._id)}
                  aria-label="Delete task"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
