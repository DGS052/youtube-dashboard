const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { google } = require('googleapis');
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json());

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);
global.userTokens = null;

app.get('/auth/google', (req, res) => {
  const scopes = [
    'https://www.googleapis.com/auth/youtube.force-ssl',
    'https://www.googleapis.com/auth/userinfo.profile'
  ];
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes
  });
  res.redirect(url);
});

app.get('/auth/google/callback', async (req, res) => {
  const { code } = req.query;
  try {
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);
    global.userTokens = tokens;
    console.log('Authentication successful! Tokens received.');
    res.redirect(process.env.FRONTEND_URL || 'http://localhost:5173');
  } catch (error) {
    console.error('Authentication me error:', error.message);
    res.status(500).send('Authentication failed');
  }
});

const apiRoutes = require('./routes/apiRoutes');
app.use('/api', apiRoutes);

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log(' MongoDB connected successfully.');
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(` Server is live on the port ${PORT} .`);
    });
  })
  .catch(err => {
    console.error('FATAL: MongoDB connection error:', err.message);
    process.exit(1);
  });