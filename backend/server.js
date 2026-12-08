require('dotenv').config();
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env.accounts') });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const apiRoutes = require('./routes');
require('./listeners/notificationListener');

const app = express();
const allowedOrigins = new Set([
  process.env.CLIENT_ORIGIN || 'http://localhost:5174',
  'http://localhost:5174'
]);

app.use(requestLogger);
app.use(cors({ origin: [...allowedOrigins] }));
app.use(express.json());
app.use('/api/v1', apiRoutes);
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({ success: false, message: 'Validation failed', details });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier' });
  }

  const status = Number.isInteger(err.status) ? err.status : 500;
  const message = status === 500 ? 'Internal server error' : err.message;
  return res.status(status).json({ success: false, message });
});

const port = Number(process.env.PORT) || 5000;
connectDB()
  .then(() => app.listen(port, () => console.log(`SwiftParcel API listening on port ${port}`)))
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message);
    process.exitCode = 1;
  });

module.exports = app;
