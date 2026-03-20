require('dotenv').config();
const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const morgan       = require('morgan');
const rateLimit    = require('express-rate-limit');
const mongoSanitize= require('express-mongo-sanitize');

const connectDB            = require('./config/db');
const routes               = require('./routes/index');
const { errorHandler }     = require('./middleware/error');
const { startCronJobs }    = require('./utils/cron');

const app = express();

// ── Connect DB ──
connectDB();

// ── Security middleware ──
app.use(helmet());
app.use(mongoSanitize());
app.use(cors({
  origin:      process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}));

// ── Rate limiting ──
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max:      100,
  message:  { success: false, message: 'Too many requests. Please try again later.' },
});
app.use('/api', limiter);

// ── Body parsing ──
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Logging (dev only) ──
if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

// ── Health check ──
app.get('/health', (req, res) =>
  res.status(200).json({ success: true, message: 'RASA API is running.', env: process.env.NODE_ENV })
);

// ── API Routes ──
app.use('/api', routes);

// ── 404 handler ──
app.use('*', (req, res) =>
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` })
);

// ── Global error handler (must be last) ──
app.use(errorHandler);

// ── Start cron jobs ──
startCronJobs();

// ── Start server ──
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 RASA API running on port ${PORT} [${process.env.NODE_ENV}]`);
  console.log(`   Health: http://localhost:${PORT}/health`);
  console.log(`   API:    http://localhost:${PORT}/api\n`);
});

module.exports = app;
