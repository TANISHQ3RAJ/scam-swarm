require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Import routers
const { router: investigateRouter } = require('./routes/investigate');
const reportRouter = require('./routes/report');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Allow frontend to connect
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/investigate', investigateRouter);
app.use('/api/report', reportRouter);

const path = require('path');
// Serve the static frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Scam Swarm AI Backend is running.' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Scam Swarm Server listening on port ${PORT}`);
});
