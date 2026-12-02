// Runs automatically on first MongoDB startup (when /data/db is empty)
const dbName = process.env.MONGO_INITDB_DATABASE || 'todoapp';
const appDb = db.getSiblingDB(dbName);

appDb.createCollection('tasks');

appDb.tasks.insertMany([
  {
    title: 'Build Docker images manually for each tier',
    completed: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    title: 'Automate the full stack with Docker Compose',
    completed: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
]);

print(`Initialized database '${dbName}' with starter tasks.`);
