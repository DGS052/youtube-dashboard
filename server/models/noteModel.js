const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  videoId: { type: String, required: true },
  text: { type: String, required: true },
  tags: [String],
}, { timestamps: true });

const Note = mongoose.model('Note', noteSchema);
module.exports = Note;