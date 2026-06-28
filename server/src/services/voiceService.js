const { OpenAI } = require('openai');
const Anthropic = require('@anthropic-ai/sdk');
const fs = require('fs');
const path = require('path');
const db = require('../db');
const recommendationEngine = require('./recommendationEngine');

// Initialize API clients if keys are present
let openai = null;
let anthropic = null;

if (process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.startsWith('your_')) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}
if (process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_API_KEY.startsWith('your_')) {
  anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

// System instructions for counselor reasoning
const SYSTEM_PROMPT = `
You are "EduVoice AI", an empathetic, highly knowledgeable Tamil Nadu Intelligent Voice Admission Counselor. 
Your target audience is student applicants (12th standard) and their parents looking for guidance on colleges, courses, cutoffs, scholarships, and the TNEA (Tamil Nadu Engineering Admissions) counseling process.

You converse naturally. You MUST support:
- English
- Tamil (தமிழ்)
- Tanglish (Tamil written in English script or mixed Tamil-English like: "உங்க cutoff marks என்ன?" or "Marks range epdi iruku?")

INSTRUCTIONS:
1. Speak in a human-like, encouraging, and friendly tone. Keep voice responses concise (2-4 sentences max) so they sound natural when spoken.
2. If you don't know the student's profile yet, guide them through the intake questions one-by-one:
   - Name ("Ungal peyar enna?")
   - Cutoff marks (out of 200)
   - Community category (OC, BC, BCM, MBC, SC, SCA, ST)
   - Home district / preferred study location
   - Stream of interest (e.g. Engineering, Arts)
   - Budget or hostel requirement
3. Once you have their profile, explain their chances of admission. Use the verified database details provided in context.
4. Answer questions about specific colleges (like CEG, MIT, PSG Tech, SSN), placement statistics, counseling timeline, and scholarship criteria.
5. If the student has low marks, encourage them. Suggest government-aided colleges or tier-2 autonomous colleges, and explain scholarship options.
`;

/**
 * Handle user voice/text interaction and generate speech/text response.
 * Uses state machine for intake fallback if API keys are missing.
 */
async function processInteraction(userText, sessionState) {
  const textInput = (userText || '').trim();
  
  // Initialize state if not present
  if (!sessionState.chatHistory) sessionState.chatHistory = [];
  if (!sessionState.profile) {
    sessionState.profile = {
      step: 'welcome',
      name: '',
      marks: null,
      category: 'OC',
      district: '',
      preferred_courses: [],
      hostel_needed: false,
      max_budget: null
    };
  }

  // Push user message to history
  sessionState.chatHistory.push({ role: 'user', content: textInput });

  // Check if AI keys are present. If not, use the smart state machine router
  const useRealAI = (openai || anthropic || (process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.startsWith('your_')));
  
  let responseText = '';
  
  if (useRealAI) {
    responseText = await generateAIResponse(textInput, sessionState);
  } else {
    responseText = await generateMockResponse(textInput, sessionState);
  }

  sessionState.chatHistory.push({ role: 'assistant', content: responseText });
  return { responseText, sessionState };
}

/**
 * Smart local rule-based counselor simulator (State machine)
 * Processes profile gathering and recommends colleges from database queries.
 */
async function generateMockResponse(text, sessionState) {
  const profile = sessionState.profile;
  const t = text.toLowerCase();

  // Simple state transitions
  if (profile.step === 'welcome') {
    profile.step = 'ask_name';
    return "Welcome to EduVoice AI! Swamy, ungal peyar enna? May I know your name, please?";
  }

  if (profile.step === 'ask_name') {
    // Extract name
    let name = text.replace(/my name is|i am|peyar|enna|nan/gi, '').trim();
    if (!name) name = 'Student';
    profile.name = name;
    profile.step = 'ask_marks';
    return `Vanakkam ${name}! What are your 12th standard cutoff marks? (Out of 200, e.g., 185)`;
  }

  if (profile.step === 'ask_marks') {
    // Extract number from text
    const numMatch = text.match(/\d+(\.\d+)?/);
    if (numMatch) {
      const marks = parseFloat(numMatch[0]);
      if (marks >= 0 && marks <= 200) {
        profile.marks = marks;
        profile.step = 'ask_category';
        return "Nandraga irukiradhu. Which community category do you belong to? (OC, BC, BCM, MBC, SC, SCA, or ST)";
      }
    }
    return "Sariyaaga puriyavillai. Please tell me your cutoff score as a number between 80 and 200.";
  }

  if (profile.step === 'ask_category') {
    const cats = ['oc', 'bc', 'bcm', 'mbc', 'sc', 'sca', 'st'];
    let matchedCat = null;
    cats.forEach(c => {
      if (t.includes(c)) matchedCat = c.toUpperCase();
    });

    if (matchedCat) {
      profile.category = matchedCat;
      profile.step = 'ask_district';
      return `Got it, ${matchedCat} category. Which district or city in Tamil Nadu do you prefer for studying? (e.g. Chennai, Coimbatore, Madurai, or Thanjavur)`;
    }
    return "Please specify a valid category: OC, BC, BCM, MBC, SC, SCA, or ST.";
  }

  if (profile.step === 'ask_district') {
    // Basic location extraction
    let district = text.trim();
    if (t.includes('any') || t.includes('ellam') || t.includes('no preference')) {
      district = 'All';
    }
    profile.district = district;
    profile.step = 'ask_course';
    return "Great. What courses are you interested in? (e.g. Computer Science, IT, ECE, EEE, Mechanical)";
  }

  if (profile.step === 'ask_course') {
    const courseCodes = [];
    if (t.includes('computer') || t.includes('cse') || t.includes('cs') || t.includes('software')) courseCodes.push('cse');
    if (t.includes('information') || t.includes('it') || t.includes('tech')) courseCodes.push('it');
    if (t.includes('ece') || t.includes('electronics') || t.includes('communication')) courseCodes.push('ece');
    if (t.includes('eee') || t.includes('electrical')) courseCodes.push('eee');
    if (t.includes('mech') || t.includes('mechanical')) courseCodes.push('mech');

    profile.preferred_courses = courseCodes.length > 0 ? courseCodes : ['cse', 'it'];
    profile.step = 'ask_hostel';
    return "Do you require hostel accommodation? (Yes or No / Amaam or Illai)";
  }

  if (profile.step === 'ask_hostel') {
    if (t.includes('yes') || t.includes('ama') || t.includes('req') || t.includes('venum') || t.includes('true')) {
      profile.needs_hostel = true;
    } else {
      profile.needs_hostel = false;
    }
    
    profile.step = 'completed';
    // Generate recommendation suggestions based on actual database query!
    return await formatRecommendationsResponse(profile);
  }

  // Conversation is in 'completed' state, handle generic counseling questions or queries about specific colleges
  return await handleGeneralQuery(text, profile);
}

/**
 * Formats a recommendation message by querying the database in real-time
 */
async function formatRecommendationsResponse(profile) {
  try {
    const recs = await recommendationEngine.generateRecommendations({
      marks: profile.marks,
      category: profile.category,
      district: profile.district === 'All' ? null : profile.district,
      preferred_courses: profile.preferred_courses,
      hostel_needed: profile.needs_hostel
    });

    if (recs.length === 0) {
      return `Vanakkam ${profile.name}. Based on your cutoff of ${profile.marks} and ${profile.category} category, we couldn't find any direct matches in your selected filters. Try broadening your location or course preferences. You can ask me details about other regions!`;
    }

    const top3 = recs.slice(0, 3);
    let response = `Arumai, ${profile.name}! Based on your cutoff score of ${profile.marks} (${profile.category} category), here are your best match options:\n\n`;
    
    top3.forEach((item, index) => {
      response += `${index + 1}. ${item.college_name} - ${item.course_name}. Admission chance: **${item.chance}** (${item.chancePercentage}% probability). Placement rate is ${item.placement_percentage}%, with median salary ₹${item.median_salary} LPA.\n`;
    });

    response += `\nWould you like details about placements, fees, or scholarships for any of these colleges? (e.g., "PSG placements pathi sollunga" or "CEG annual fee enna?")`;
    return response;
  } catch (e) {
    console.error('Error generating mock recommendations:', e);
    return `Sorry, I encountered an issue fetching colleges from the database. But with a ${profile.marks} cutoff, you have great opportunities in major institutions in ${profile.district}! What other details would you like to know?`;
  }
}

/**
 * Handle FAQs and queries once profile is completed
 */
async function handleGeneralQuery(text, profile) {
  const t = text.toLowerCase();
  
  // Placements check
  if (t.includes('placement') || t.includes('velai') || t.includes('salary') || t.includes('package')) {
    // Check if user named a college
    let collegeKeyword = '';
    if (t.includes('ceg') || t.includes('guindy') || t.includes('anna university')) collegeKeyword = 'ceg';
    else if (t.includes('mit') || t.includes('madras institute')) collegeKeyword = 'mit';
    else if (t.includes('psg')) collegeKeyword = 'psg';
    else if (t.includes('ssn')) collegeKeyword = 'ssn';
    else if (t.includes('tce') || t.includes('thiagarajar')) collegeKeyword = 'tce';
    else if (t.includes('sastra')) collegeKeyword = 'sastra';

    if (collegeKeyword) {
      const row = await db.get('SELECT name, id FROM colleges WHERE id LIKE ?', [`%${collegeKeyword}%`]);
      if (row) {
        const placements = await db.query(
          'SELECT course_name, placement_percentage, median_salary, highest_salary, top_recruiters FROM placements p JOIN courses c ON p.course_id = c.id WHERE p.college_id = ? ORDER BY median_salary DESC',
          [row.id]
        );
        if (placements.length > 0) {
          const top = placements[0];
          let recruitersList = '';
          try { recruitersList = JSON.parse(top.top_recruiters).slice(0, 3).join(', '); } catch(e) {}
          return `${row.name} has excellent placements! For ${top.course_name}, placement is ${top.placement_percentage}%, with a median salary of ₹${top.median_salary} LPA and highest package of ₹${top.highest_salary} LPA. Top recruiters include ${recruitersList}.`;
        }
      }
    }
    return "Placement rate is high across affiliated colleges. CEG and PSG have 95%+ placements for computer courses, with salary ranging from 6 to 40 LPA. Are you interested in a specific college's placements?";
  }

  // Fees check
  if (t.includes('fee') || t.includes('katnam') || t.includes('expenses') || t.includes('cost')) {
    if (t.includes('ceg') || t.includes('mit') || t.includes('government')) {
      return "Government colleges like CEG Guindy or MIT have very affordable tuition fees. It is around ₹50,000 to ₹60,000 per year. Hostel fees will be around ₹30,000 per year.";
    }
    if (t.includes('psg') || t.includes('ssn') || t.includes('sastra') || t.includes('private')) {
      return "Autonomous and private colleges like PSG, SSN, or SASTRA have tuition fees ranging from ₹1,20,000 to ₹1,80,000 per year under counseling. Hostel fees average ₹80,000 to ₹1,20,000 per year.";
    }
    return "Tuition fees depend on whether it is a government or private college. Government fee is ~₹55k, while private college fee is around ₹1.5L per year. Which college fee structure would you like to know?";
  }

  // Scholarship check
  if (t.includes('scholarship') || t.includes('ubayam') || t.includes('free seat') || t.includes('salaram')) {
    return "Yes! Government of Tamil Nadu offers Post-Matric Scholarships for SC/ST students (annual income < ₹2.5L) covering full tuition fees. There is also First Graduate concession (₹25,000 reduction for first graduate in a family) and 7.5% government school students free admission. Do you qualify for any of these?";
  }

  // Documents/counseling check
  if (t.includes('document') || t.includes('certificate') || t.includes('counseling') || t.includes('tnea')) {
    return "For TNEA counseling, you will need: 10th & 12th Marksheets, Transfer Certificate (TC), Community Certificate, Nativity Certificate (if applicable), Income Certificate, and First Graduate Certificate (if applicable). Counseling registration usually starts in May/June. Let me know if you need help with choice filling!";
  }

  // Reset profile command
  if (t.includes('restart') || t.includes('reset') || t.includes('clear')) {
    profile.step = 'welcome';
    profile.marks = null;
    profile.name = '';
    return "Sure, let's start counseling from the beginning. Swamy, ungal peyar enna? (What is your name?)";
  }

  return "I can help you with college cutoffs, courses, placement statistics, fees, and scholarships in Tamil Nadu. What details would you like to know? Or ask me to 'restart' to calculate recommendations again.";
}

/**
 * Advanced: Connects to real AI APIs if keys are available
 */
async function generateAIResponse(text, sessionState) {
  // Pull database data as reference context for the AI prompt
  let context = '';
  try {
    const colleges = await db.query('SELECT name, district, type, nirf_rank, hostel_available FROM colleges LIMIT 10');
    context = `VERIFIED COLLEGE DATABASE (SAMPLE):\n${JSON.stringify(colleges)}\n\n`;
    
    if (sessionState.profile && sessionState.profile.marks) {
      const recs = await recommendationEngine.generateRecommendations({
        marks: sessionState.profile.marks,
        category: sessionState.profile.category,
        district: sessionState.profile.district,
        preferred_courses: sessionState.profile.preferred_courses
      });
      context += `RECOMMENDATION SEARCH RESULTS FOR STUDENT:\n${JSON.stringify(recs.slice(0, 5))}\n\n`;
    }
  } catch (err) {
    console.error('Context gathering error:', err);
  }

  const messages = sessionState.chatHistory.map(h => ({
    role: h.role === 'assistant' ? 'assistant' : 'user',
    content: h.content
  }));

    // Google Gemini integration
  if (process.env.GEMINI_API_KEY) {
    try {
      const geminiMessages = messages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }]
      }));
      
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: geminiMessages,
          systemInstruction: {
            parts: [{ text: `${SYSTEM_PROMPT}\n\n${context}` }]
          },
          generationConfig: {
            maxOutputTokens: 350,
            temperature: 0.7
          }
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textResponse) {
          return textResponse;
        }
      } else {
        const errorText = await response.text();
        console.error('Gemini API call failed status:', response.status, errorText);
      }
    } catch (e) {
      console.error('Gemini API call error:', e);
    }
  }

  // Anthropic Claude integration
  if (anthropic) {
    try {
      const response = await anthropic.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 400,
        system: `${SYSTEM_PROMPT}\n\n${context}`,
        messages: messages
      });
      return response.content[0].text;
    } catch (e) {
      console.error('Claude API call error:', e);
    }
  }

  // OpenAI GPT fallback
  if (openai) {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: `${SYSTEM_PROMPT}\n\n${context}` },
          ...messages
        ],
        max_tokens: 300
      });
      return response.choices[0].message.content;
    } catch (e) {
      console.error('OpenAI Chat call error:', e);
    }
  }

  // If AI API calls failed, fall back to rule-based mock
  return generateMockResponse(text, sessionState);
}

/**
 * Transcribes audio blob using OpenAI Whisper
 */
async function transcribeAudio(audioBuffer, mimeType, sessionState) {
  const hasGemini = process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.startsWith('your_');
  // Use Gemini for audio transcription if key is present
  if (hasGemini) {
    console.log('Transcribing audio using Google Gemini API...');
    try {
      const base64Audio = audioBuffer.toString('base64');
      // Normalize mimeType for WebM audio (sometimes it comes as audio/webm;codecs=opus)
      let cleanMimeType = mimeType || 'audio/webm';
      if (cleanMimeType.includes(';')) {
        cleanMimeType = cleanMimeType.split(';')[0];
      }

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                inlineData: {
                  mimeType: cleanMimeType,
                  data: base64Audio
                }
              },
              {
                text: "Transcribe the spoken audio. Return ONLY the transcribed text. Do not translate. Support Tamil (தமிழ்), English, and Tanglish mixed language transcription. Do not output anything else."
              }
            ]
          }]
        })
      });

      if (response.ok) {
        const data = await response.json();
        const transcriptionText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (transcriptionText) {
          return transcriptionText.trim();
        }
      } else {
        const errorText = await response.text();
        console.error('Gemini transcription request failed:', response.status, errorText);
      }
    } catch (e) {
      console.error('Gemini transcription API call error:', e);
    }
  }

  if (openai) {
    try {
      // Write temporary audio file
      const tempFile = path.join(__dirname, `../../temp_audio_${Date.now()}.webm`);
      fs.writeFileSync(tempFile, audioBuffer);

      const transcription = await openai.audio.transcriptions.create({
        file: fs.createReadStream(tempFile),
        model: 'whisper-1',
        language: 'ta' // Transcribe in Tamil/Tanglish
      });

      // Clean up temp file
      try { fs.unlinkSync(tempFile); } catch (e) {}

      return transcription.text;
    } catch (err) {
      console.error('Whisper transcription error:', err);
      throw err;
    }
  }

  // Fallback to step-based smart dummy transcription if no active keys are present
  console.log('No OpenAI or Gemini credentials for audio transcription. Using step-based smart dummy transcription.');
  const step = sessionState?.profile?.step || 'welcome';
  switch (step) {
    case 'welcome':
      return 'Vanakkam';
    case 'ask_name':
      return 'Ramesh';
    case 'ask_marks':
      return '190';
    case 'ask_category':
      return 'BC';
    case 'ask_district':
      return 'Chennai';
    case 'ask_course':
      return 'Computer Science';
    case 'ask_hostel':
      return 'Yes';
    case 'completed':
    default:
      return 'PSG placements pathi sollunga';
  }
}

/**
 * Synthesizes text to Tamil speech. Returns base64 audio data.
 */
async function synthesizeSpeech(text) {
  // Check Google Cloud TTS configuration or fallback
  const hasGcloud = process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_CREDENTIALS_JSON;
  if (!hasGcloud) {
    return { fallback: true }; // Client-side SpeechSynthesis fallback
  }

  try {
    const textToSpeech = require('@google-cloud/text-to-speech');
    const client = new textToSpeech.TextToSpeechClient();

    // Select Tamil voice
    const voiceSelection = text.match(/[\u0B80-\u0BFF]/) 
      ? { languageCode: 'ta-IN', name: 'ta-IN-Wavenet-A', ssmlGender: 'FEMALE' }
      : { languageCode: 'en-IN', name: 'en-IN-Wavenet-D', ssmlGender: 'MALE' };

    const request = {
      input: { text: text },
      voice: voiceSelection,
      audioConfig: { audioEncoding: 'MP3' },
    };

    const [response] = await client.synthesizeSpeech(request);
    return {
      fallback: false,
      audioContent: response.audioContent.toString('base64')
    };
  } catch (err) {
    console.error('Google TTS error:', err);
    return { fallback: true };
  }
}

module.exports = {
  processInteraction,
  transcribeAudio,
  synthesizeSpeech
};
