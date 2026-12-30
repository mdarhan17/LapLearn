// Start file: checks the settings, connects MongoDB, then starts the server.
import http from 'node:http';
import app from './app.js';
import { brand } from './config/brand.js';
import { connectDatabase } from './config/db.js';
import { checkEnv, env } from './config/env.js';
import { startSockets } from './sockets/chat.js';
import { startReminders } from './utils/reminders.js';

checkEnv();
try {
  const name = await connectDatabase();
  console.log(`MongoDB connected. Database: ${name}`);
} catch (error) {
  console.error('\nMongoDB is not connected.\n' + error.message + '\n');
  process.exit(1);
}

const server = http.createServer(app);
startSockets(server);
startReminders();
server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${env.port} is already in use. Change PORT in server/.env.` : error);
  process.exit(1);
});
server.listen(env.port, () => console.log(`${brand.name} server is running on http://localhost:${env.port}`));
