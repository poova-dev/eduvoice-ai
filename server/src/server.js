const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');
const recommendationEngine = require('./services/recommendationEngine');
const voiceService = require('./services/voiceService');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Memory storage for temporary voice uploads
const upload = multer({ storage: multer.memoryStorage() });

// Initialize database (only for SQLite local setup. PG runs through migrations)
async function initDb() {
  if (!db.isPostgres) {
    console.log('Running local SQLite initial check...');
    // Seed db if colleges table is empty
    try {
      const count = await db.get('SELECT COUNT(*) as count FROM colleges');
      if (count.count === 0) {
        console.log('Database empty. Running seed script...');
        require('../../database/seed.js');
      } else {
        console.log(`Database already has ${count.count} colleges loaded.`);
      }
    } catch (e) {
      console.log('Tables do not exist yet. Running seed script to initialize...');
      try {
        const seed = require('../../database/seed');
      } catch (err) {
        console.error('Initial seeding error:', err);
      }
    }
  }
}

// ---------------- USER SESSION ENDPOINT ----------------
app.post('/api/session/init', (req, res) => {
  const sessionId = uuidv4();
  const sessionState = {
    sessionId,
    chatHistory: [],
    profile: {
      step: 'welcome',
      name: '',
      marks: null,
      category: 'OC',
      district: '',
      preferred_courses: [],
      hostel_needed: false,
      max_budget: null
    }
  };
  res.json({ sessionId, sessionState });
});

// ---------------- COLLEGE DETAILS ENDPOINTS ----------------
app.get('/api/colleges', async (req, res) => {
  try {
    const district = req.query.district;
    const type = req.query.type;
    
    let sql = 'SELECT * FROM colleges';
    const params = [];
    
    if (district || type) {
      sql += ' WHERE';
      const filters = [];
      if (district) {
        filters.push(' district LIKE ?');
        params.push(`%${district}%`);
      }
      if (type) {
        filters.push(' type = ?');
        params.push(type);
      }
      sql += filters.join(' AND');
    }
    
    sql += ' ORDER BY nirf_rank ASC, name ASC';
    const rows = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/colleges/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const college = await db.get('SELECT * FROM colleges WHERE id = ?', [id]);
    
    if (!college) {
      return res.status(404).json({ error: 'College not found' });
    }
    
    // Fetch courses
    const courses = await db.query(
      'SELECT c.*, p.placement_percentage, p.median_salary, p.highest_salary FROM courses c LEFT JOIN placements p ON p.course_id = c.id AND p.college_id = c.college_id WHERE c.college_id = ?',
      [id]
    );
    
    // Fetch scholarships
    const scholarships = await db.query('SELECT * FROM scholarships WHERE college_id = ?', [id]);
    
    res.json({
      ...college,
      courses,
      scholarships
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- RECOMMENDATIONS ENDPOINT ----------------
app.post('/api/recommendations', async (req, res) => {
  try {
    const preferences = req.body;
    const recommendations = await recommendationEngine.generateRecommendations(preferences);
    res.json(recommendations);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------------- VOICE / CHAT INTERACTIONS ----------------
app.post('/api/voice/interact', upload.single('audio'), async (req, res) => {
  try {
    let sessionState = {};
    if (req.body.sessionState) {
      sessionState = JSON.parse(req.body.sessionState);
    }
    
    let text = req.body.text || '';
    
    // If audio file is provided, transcribe it first
    if (req.file) {
      console.log(`Transcribing audio file of size ${req.file.size} bytes...`);
      try {
        text = await voiceService.transcribeAudio(req.file.buffer, req.file.mimetype, sessionState);
        console.log(`Transcription result: "${text}"`);
      } catch (err) {
        console.error('Whisper transcription failed, using text fallback if present.', err);
        if (!text) {
          return res.status(400).json({ error: 'Audio transcription failed and no text fallback provided.' });
        }
      }
    }
    
    if (!text || text.trim() === '') {
      return res.status(400).json({ error: 'No speech or text inputs received' });
    }
    
    // Process conversation step
    const result = await voiceService.processInteraction(text, sessionState);
    const responseText = result.responseText;
    const updatedSession = result.sessionState;
    
    // Synthesize response voice
    const ttsResult = await voiceService.synthesizeSpeech(responseText);
    
    res.json({
      userInput: text,
      responseText,
      sessionState: updatedSession,
      voiceResponse: ttsResult.fallback ? null : ttsResult.audioContent,
      voiceFallback: ttsResult.fallback
    });
  } catch (err) {
    console.error('Voice interact error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ---------------- SAVE CONVERSATION & FEEDBACK ----------------
app.post('/api/conversations/feedback', async (req, res) => {
  try {
    const { user_id, conversation_log, recommendations_given, user_feedback, duration_minutes } = req.body;
    
    const id = uuidv4();
    await db.run(
      `INSERT INTO conversations (id, user_id, conversation_log, recommendations_given, user_feedback, duration_minutes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id,
        user_id || 'anonymous_student',
        JSON.stringify(conversation_log),
        JSON.stringify(recommendations_given),
        user_feedback,
        duration_minutes || 1
      ]
    );
    res.json({ success: true, conversationId: id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start the server
app.listen(PORT, async () => {
  console.log(`EduVoice AI Counselor Server running on port ${PORT}`);
  await initDb();
});
