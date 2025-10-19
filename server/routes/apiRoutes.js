const express = require('express');
const router = express.Router();
const { google } = require('googleapis');

const Note = require('../models/noteModel');
const EventLog = require('../models/eventLogModel');

const getYouTubeService = (req, res) => {
  const tokens = global.userTokens; 
  if (!tokens) {
    res.status(401).json({ message: 'User not authenticated' });
    return null;
  }
  
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  oauth2Client.setCredentials(tokens);
  
  return google.youtube({ version: 'v3', auth: oauth2Client });
};

const logEvent = async (level, message, meta = {}) => {
  try {
    const log = new EventLog({ level, message, meta });
    await log.save();
  } catch (error) {
    console.error('Logging failed:', error);
  }
};

router.get('/video-details', async (req, res) => {
  const youtube = getYouTubeService(req, res);
  if (!youtube) return;

  const { videoId } = req.query;
  if (!videoId) {
    return res.status(400).json({ message: 'Video ID is required' });
  }

  try {
    const videoResponse = await youtube.videos.list({
      part: 'snippet,statistics',
      id: videoId,
    });
    const commentsResponse = await youtube.commentThreads.list({
      part: 'snippet,replies',
      videoId: videoId,
    });
    
    await logEvent('INFO', 'Fetched video details and comments.', { videoId, endpoint: req.originalUrl, method: 'GET' });
    res.json({
      details: videoResponse.data.items[0],
      comments: commentsResponse.data.items,
    });
  } catch (error) {
    console.error('Error fetching video data:', error.message);
    await logEvent('ERROR', 'Failed to fetch video data.', { videoId, error: error.message });
    res.status(500).json({ message: 'Failed to fetch video data from YouTube' });
  }
});

router.put('/update-video', async (req, res) => {
  const youtube = getYouTubeService(req, res);
  if (!youtube) return;

  const { videoId } = req.query;
  const { title, description } = req.body;

  try {
    const videoResponse = await youtube.videos.list({ part: 'snippet', id: videoId });
    if (videoResponse.data.items.length === 0) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const video = videoResponse.data.items[0];
    video.snippet.title = title;
    video.snippet.description = description;

    await youtube.videos.update({ part: 'snippet', requestBody: video });
    
    await logEvent('INFO', 'Updated video title and description.', { videoId });
    res.json({ message: 'Video updated successfully!' });
  } catch (error) {
    console.error('Error updating video:', error.message);
    await logEvent('ERROR', 'Failed to update video.', { videoId, error: error.message });
    res.status(500).json({ message: 'Failed to update video' });
  }
});

router.post('/comments/add', async (req, res) => {
  const youtube = getYouTubeService(req, res);
  if (!youtube) return;

  const { videoId, text } = req.body;

  try {
    const response = await youtube.commentThreads.insert({
      part: 'snippet',
      requestBody: { snippet: { videoId: videoId, topLevelComment: { snippet: { textOriginal: text } } } },
    });
    
    await logEvent('INFO', 'Added a new comment.', { videoId });
    res.status(201).json(response.data);
  } catch (error) {
    console.error('Error posting comment:', error.message);
    await logEvent('ERROR', 'Failed to post comment.', { videoId, error: error.message });
    res.status(500).json({ message: 'Failed to post comment' });
  }
});

router.post('/comments/reply', async (req, res) => {
    const youtube = getYouTubeService(req, res);
    if (!youtube) return;
    const { parentId, text } = req.body;
    try {
        const response = await youtube.comments.insert({
            part: 'snippet',
            requestBody: { snippet: { parentId: parentId, textOriginal: text } }
        });
        await logEvent('INFO', 'Replied to a comment.', { commentId: parentId });
        res.status(201).json(response.data);
    } catch (error) {
        console.error('Error posting reply:', error.message);
        await logEvent('ERROR', 'Failed to post reply.', { commentId: parentId, error: error.message });
        res.status(500).json({ message: 'Failed to post reply' });
    }
});

router.delete('/comments/delete', async (req, res) => {
  const youtube = getYouTubeService(req, res);
  if (!youtube) return;

  const { commentId } = req.query;
  try {
    await youtube.comments.delete({ id: commentId });
    await logEvent('INFO', 'Deleted a comment.', { commentId });
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting comment:', error.message);
    await logEvent('ERROR', 'Failed to delete comment.', { commentId, error: error.message });
    res.status(500).json({ message: 'Failed to delete comment' });
  }
});

router.get('/notes', async (req, res) => {
  const { videoId } = req.query;
  try {
    const notes = await Note.find({ videoId }).sort({ createdAt: -1 });
    res.json(notes);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch notes' });
  }
});

router.post('/notes/add', async (req, res) => {
  const { videoId, text, tags } = req.body;
  try {
    const newNote = new Note({ videoId, text, tags });
    await newNote.save();
    await logEvent('INFO', 'Added a new note.', { videoId });
    res.status(201).json(newNote);
  } catch (error) {
    res.status(500).json({ message: 'Failed to save note' });
  }
});

router.get('/notes/search', async (req, res) => {
  const { videoId, query } = req.query;
  try {
    const searchRegex = new RegExp(query, 'i');
    const notes = await Note.find({
      videoId: videoId,
      $or: [ { text: { $regex: searchRegex } }, { tags: { $regex: searchRegex } } ]
    });
    res.json(notes);
  } catch (error) {
    res.status(500).json({ message: 'Failed to search notes' });
  }
});

module.exports = router;