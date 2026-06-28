# EduVoice AI 🎓🎤

EduVoice AI is an empathetic, highly knowledgeable Tamil Nadu Intelligent Voice Admission Counselor. It is designed to guide student applicants (12th standard) and their parents through the college admission, course selection, cutoff analysis, scholarship options, and the TNEA (Tamil Nadu Engineering Admissions) counseling process.

The application is highly interactive, supporting natural spoken voice or text in:
- **English**
- **Tamil (தமிழ்)**
- **Tanglish** (Tamil written in English script or mixed Tamil-English, e.g., *"Unga cutoff marks enna?"*)

---

## 🚀 Key Features

1. **Intelligent Onboarding Questionnaire**: Naturally guides students through intake questions:
   - Name extraction
   - 12th Cutoff marks (out of 200)
   - Community category (OC, BC, BCM, MBC, SC, SCA, ST)
   - Preferred study location/district
   - Course interests (e.g. CSE, IT, ECE, EEE, Mechanical)
   - Hostel accommodation and budget constraints
2. **Real-time College Recommendations**: Leverages a verified college database to evaluate matching cutoff probabilities and suggest the top 3 best-fit options.
3. **Interactive Q&A / FAQs**: Handles detailed inquiries about:
   - Placement stats (median salary, highest packages, top recruiters)
   - Tuition and hostel fee structures
   - Government and private scholarships (Post-Matric, First Graduate, 7.5% government school quotas)
   - Required counseling documents and timeline
4. **Dual Interaction Modes**:
   - **Real AI Mode**: Connects to Google Gemini, OpenAI (GPT-4o), or Anthropic (Claude) for advanced LLM reasoning, combined with Google Text-to-Speech.
   - **Offline / Dummy Mode**: Falls back to a local, rule-based counselor state machine and browser-native speech synthesis (Web Speech API). Voice uploads use a smart step-based dummy transcription fallback.

---

## 🛠️ Architecture & Tech Stack

### Frontend (Client)
- **Vite + React.js**: Fast, modern frontend framework.
- **Web Audio API**: Captures voice input directly from the user's microphone.
- **Web Speech API**: Browser-native fallback for speech synthesis.

### Backend (Server)
- **Node.js + Express**: REST API server.
- **Multer**: Memory storage for audio stream uploads.
- **SQLite / PostgreSQL**: Local SQLite setup (`eduvoice.db`) with fallback option for Supabase PostgreSQL.

---

## ⚙️ Local Development Setup

### 1. Prerequisites
- **Node.js** (v18.x or higher)
- **npm** (v9.x or higher)

### 2. Backend Setup
1. Open your terminal and navigate to the `server/` directory:
   ```bash
   cd server
   ```
2. Install the server dependencies:
   ```bash
   npm install
   ```
3. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
4. Edit the `.env` file to configure your keys (e.g., `GEMINI_API_KEY`, `LIVEKIT_URL`, etc.). If you leave them empty/dummy, the server will automatically run in the **Offline / Dummy Mode**.
5. Start the backend server:
   ```bash
   npm start
   ```
   *Note: On first run, this will automatically initialize and seed the SQLite database with college cutoff, placements, and scholarship data.*

### 3. Frontend Setup
1. Open a new terminal and navigate to the `client/` directory:
   ```bash
   cd client
   ```
2. Install the client dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to `http://localhost:5173`.

---

## 🔒 Offline & Security Best Practices

To protect private credentials, the active API key has been removed from `server/.env` and replaced with a placeholder. The `.gitignore` file has been configured to prevent committing the `.env` configuration file or database files to your git repository.

In the absence of active API keys:
- The system automatically triggers the counselor state machine (`generateMockResponse`) to handle onboarding.
- Audio transcriptions use a smart step-based dummy transcription fallback (e.g. transcribing your speech based on the current boarding step) so that you can still test the voice intake flow end-to-end.
- Voice response speech synthesis falls back to your browser's native text-to-speech engine.
