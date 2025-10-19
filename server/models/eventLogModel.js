const mongoose = require('mongoose');

const eventLogSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  level: { type: String, required: true, enum: ['INFO', 'ERROR', 'WARN'] },
  message: { type: String, required: true },
  meta: {
    videoId: String,
    userId: String,
    endpoint: String,
    method: String,
  },
});

const EventLog = mongoose.model('EventLog', eventLogSchema);
module.exports = EventLog;