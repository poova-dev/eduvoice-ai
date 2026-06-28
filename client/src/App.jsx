import React, { useState, useEffect, useRef } from 'react';

export default function App() {
  // Session State
  const [sessionId, setSessionId] = useState(null);
  const [sessionState, setSessionState] = useState(null);
  const [messages, setMessages] = useState([]);
  const [profile, setProfile] = useState({
    name: '',
    marks: '',
    category: 'OC',
    district: '',
    preferred_courses: [],
    needs_hostel: false,
    max_budget: ''
  });

  // UI / App State
  const [textInput, setTextInput] = useState('');
  const [appState, setAppState] = useState('idle'); // 'idle' | 'listening' | 'recording' | 'processing' | 'speaking'
  const [language, setLanguage] = useState('tanglish'); // 'tamil' | 'english' | 'tanglish'
  const [recommendations, setRecommendations] = useState([]);
  const [selectedCollege, setSelectedCollege] = useState(null);
  
  // Audio Recording Refs & States
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const messagesEndRef = useRef(null);
  const currentAudioRef = useRef(null);

  // Initialize Session on Load
  useEffect(() => {
    initSession();
    // Load default colleges
    fetchRecommendations({ marks: 0 }); // Fetch general list initially
  }, []);

  // Sync scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Sync profile when sessionState updates
  useEffect(() => {
    if (sessionState && sessionState.profile) {
      const p = sessionState.profile;
      setProfile({
        name: p.name || '',
        marks: p.marks || '',
        category: p.category || 'OC',
        district: p.district || '',
        preferred_courses: p.preferred_courses || [],
        needs_hostel: p.needs_hostel || false,
        max_budget: p.max_budget || ''
      });

      // Update messages list
      if (sessionState.chatHistory) {
        setMessages(sessionState.chatHistory);
      }

      // If profile is completed or marks are provided, trigger TNEA recommendations
      if (p.marks) {
        fetchRecommendations(p);
      }
    }
  }, [sessionState]);

  const initSession = async () => {
    try {
      const res = await fetch('/api/session/init', { method: 'POST' });
      const data = await res.json();
      setSessionId(data.sessionId);
      setSessionState(data.sessionState);
      
      // Seed welcome message
      setMessages([
        { 
          role: 'assistant', 
          content: "வணக்கம்! Welcome to EduVoice AI. I am your Tamil Nadu college counselor counselor. Swami, ungal peyar enna? May I know your name?" 
        }
      ]);
    } catch (err) {
      console.error('Session initialization error:', err);
    }
  };

  const fetchRecommendations = async (pref) => {
    try {
      const res = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          marks: parseFloat(pref.marks) || 160,
          category: pref.category || 'OC',
          district: pref.district === 'All' ? null : pref.district,
          preferred_courses: pref.preferred_courses && pref.preferred_courses.length > 0 ? pref.preferred_courses : null,
          hostel_needed: pref.needs_hostel,
          max_budget: pref.max_budget ? parseFloat(pref.max_budget) : null
        })
      });
      const data = await res.json();
      setRecommendations(data);
    } catch (err) {
      console.error('Recommendations fetch error:', err);
    }
  };

  // Sound Wave Animation Loop for canvas
  const drawWave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);
    
    // Draw grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let i = 0; i < width; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, height);
      ctx.stroke();
    }

    ctx.strokeStyle = appState === 'recording' ? '#ef4444' : appState === 'speaking' ? '#06b6d4' : '#6366f1';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    const numPoints = 40;
    const spacing = width / numPoints;
    ctx.beginPath();
    
    for (let i = 0; i < numPoints; i++) {
      const x = i * spacing;
      let amplitude = 4;
      if (appState === 'recording') {
        amplitude = 12 + Math.sin(i * 0.4 + Date.now() * 0.01) * 24 * Math.random();
      } else if (appState === 'speaking') {
        amplitude = 10 + Math.cos(i * 0.25 + Date.now() * 0.015) * 18 * Math.random();
      } else if (appState === 'processing') {
        amplitude = 4 + Math.sin(i * 0.1 + Date.now() * 0.02) * 8;
      } else {
        amplitude = 2 + Math.sin(i * 0.08 + Date.now() * 0.005) * 3;
      }
      
      const yOffset = (height / 2) + Math.sin(i * 0.15 + Date.now() * 0.008) * amplitude;
      
      if (i === 0) {
        ctx.moveTo(x, yOffset);
      } else {
        ctx.lineTo(x, yOffset);
      }
    }
    ctx.stroke();
    
    animationFrameRef.current = requestAnimationFrame(drawWave);
  };

  useEffect(() => {
    animationFrameRef.current = requestAnimationFrame(drawWave);
    return () => cancelAnimationFrame(animationFrameRef.current);
  }, [appState]);

  // Audio Playback
  const speakResponse = (text, base64Audio, fallback) => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
    }
    
    if (base64Audio) {
      setAppState('speaking');
      const audioUrl = `data:audio/mp3;base64,${base64Audio}`;
      const audio = new Audio(audioUrl);
      currentAudioRef.current = audio;
      audio.play();
      audio.onended = () => setAppState('idle');
      audio.onerror = () => triggerBrowserSpeech(text);
    } else if (fallback) {
      triggerBrowserSpeech(text);
    }
  };

  const triggerBrowserSpeech = (text) => {
    if (!window.speechSynthesis) return setAppState('idle');
    
    window.speechSynthesis.cancel();
    setAppState('speaking');

    const cleanText = text.replace(/[\*\#\-\[\]]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    const hasTamil = /[\u0B80-\u0BFF]/.test(text);
    const voices = window.speechSynthesis.getVoices();
    
    if (hasTamil) {
      const taVoice = voices.find(v => v.lang.includes('ta'));
      if (taVoice) utterance.voice = taVoice;
      utterance.lang = 'ta-IN';
    } else {
      const enInVoice = voices.find(v => v.lang.includes('en-IN') || v.lang.includes('en'));
      if (enInVoice) utterance.voice = enInVoice;
      utterance.lang = 'en-IN';
    }

    utterance.rate = 1.05;
    utterance.onend = () => setAppState('idle');
    utterance.onerror = () => setAppState('idle');
    
    window.speechSynthesis.speak(utterance);
  };

  // Recording Actions
  const startRecording = async () => {
    if (isRecording) return;
    
    if (currentAudioRef.current) currentAudioRef.current.pause();
    if (window.speechSynthesis) window.speechSynthesis.cancel();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await sendAudioInteraction(audioBlob);
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setAppState('recording');
    } catch (err) {
      console.error('Microphone access denied:', err);
      alert('Could not access microphone. Please write your query instead.');
    }
  };

  const stopRecording = () => {
    if (!isRecording) return;
    mediaRecorderRef.current.stop();
    setIsRecording(false);
    setAppState('processing');
  };

  // Network Communication
  const sendTextInteraction = async (e) => {
    e.preventDefault();
    if (!textInput.trim() || appState === 'processing') return;

    const queryText = textInput;
    setTextInput('');
    setAppState('processing');
    
    setMessages(prev => [...prev, { role: 'user', content: queryText }]);

    try {
      const formData = new FormData();
      formData.append('text', queryText);
      formData.append('sessionState', JSON.stringify(sessionState));

      const res = await fetch('/api/voice/interact', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      
      setSessionState(data.sessionState);
      speakResponse(data.responseText, data.voiceResponse, data.voiceFallback);
    } catch (err) {
      console.error('Interaction error:', err);
      setAppState('idle');
    }
  };

  const sendAudioInteraction = async (audioBlob) => {
    setAppState('processing');
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'voice.webm');
      formData.append('sessionState', JSON.stringify(sessionState));

      const res = await fetch('/api/voice/interact', {
        method: 'POST',
        body: formData
      });
      
      if (!res.ok) throw new Error('Interaction request failed');

      const data = await res.json();
      setSessionState(data.sessionState);
      speakResponse(data.responseText, data.voiceResponse, data.voiceFallback);
    } catch (err) {
      console.error('Audio interaction error:', err);
      setAppState('idle');
      alert('Failed to process voice request. Please check server logs.');
    }
  };

  const resetCounselor = async () => {
    if (currentAudioRef.current) currentAudioRef.current.pause();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setAppState('processing');

    try {
      const formData = new FormData();
      formData.append('text', 'restart');
      formData.append('sessionState', JSON.stringify(sessionState));

      const res = await fetch('/api/voice/interact', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      setSessionState(data.sessionState);
      speakResponse(data.responseText, data.voiceResponse, data.voiceFallback);
      setRecommendations([]);
    } catch (e) {
      console.error('Reset error:', e);
      setAppState('idle');
    }
  };

  const handleSaveFeedback = async (type) => {
    try {
      await fetch('/api/conversations/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: profile.name || 'anonymous_student',
          conversation_log: messages,
          recommendations_given: recommendations.slice(0, 5).map(r => r.college_name),
          user_feedback: type,
          duration_minutes: 2
        })
      });
      alert('Thank you for your feedback!');
    } catch (err) {
      console.error('Feedback save error:', err);
    }
  };

  const handlePrefChange = (field, val) => {
    const updatedProfile = { ...profile, [field]: val };
    setProfile(updatedProfile);
    
    if (sessionState) {
      const updatedState = {
        ...sessionState,
        profile: {
          ...sessionState.profile,
          [field]: val
        }
      };
      setSessionState(updatedState);
    }

    if (updatedProfile.marks) {
      fetchRecommendations(updatedProfile);
    }
  };

  return (
    <div className="app-wrapper">
      {/* Header HUD */}
      <header className="header-hud glass-panel">
        <div className="header-branding">
          <div className="header-logo-badge">
            <svg xmlns="http://www.w3.org/2000/svg" className="header-logo-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </div>
          <div className="header-titles">
            <h1>
              EduVoice AI
              <span>TNEA Counselor</span>
            </h1>
            <p>Tamil Nadu Intelligent Voice Admission Counselor</p>
          </div>
        </div>

        <div className="header-controls">
          <div className="lang-toggle-group">
            <button 
              onClick={() => setLanguage('tamil')}
              className={`lang-btn ${language === 'tamil' ? 'active' : ''}`}
            >
              தமிழ்
            </button>
            <button 
              onClick={() => setLanguage('tanglish')}
              className={`lang-btn ${language === 'tanglish' ? 'active' : ''}`}
            >
              Tanglish
            </button>
            <button 
              onClick={() => setLanguage('english')}
              className={`lang-btn ${language === 'english' ? 'active' : ''}`}
            >
              English
            </button>
          </div>

          <button onClick={resetCounselor} className="restart-btn">
            <svg xmlns="http://www.w3.org/2000/svg" className="restart-btn-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89M9 11l3-3 3 3m-3-3v12" />
            </svg>
            Restart Flow
          </button>
        </div>
      </header>

      {/* Main Grid Workspace */}
      <main className="app-grid">
        
        {/* SIDEBAR: Voice & Avatar HUD */}
        <section className="sidebar-wrapper">
          
          {/* Avatar & Voice Interface */}
          <div className="avatar-card glass-panel">
            <div className="avatar-glow-bg" />

            <div style={{ marginBottom: '12px' }}>
              <span className={`badge ${
                appState === 'recording' ? 'badge-danger' : 
                appState === 'speaking' ? 'badge-secondary' : 
                appState === 'processing' ? 'badge-warning' : 'badge-primary'
              }`}>{appState}</span>
            </div>

            {/* Glowing Avatar */}
            <div className={`avatar-orbit ${
              appState === 'recording' ? 'counselor-avatar-glow' : 
              appState === 'speaking' ? 'counselor-avatar-pulse' : ''
            }`}>
              <div className="avatar-inner">
                {appState === 'processing' ? (
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    <span className="wave-bar" style={{ animationDelay: '0ms', background: 'var(--accent-violet)' }} />
                    <span className="wave-bar" style={{ animationDelay: '150ms', background: 'var(--accent-secondary)' }} />
                    <span className="wave-bar" style={{ animationDelay: '300ms', background: 'var(--accent-primary)' }} />
                  </div>
                ) : (
                  <div className="avatar-emoji">🎙️</div>
                )}
              </div>
            </div>

            <div className="avatar-card-info">
              <h2>Poova Counsel</h2>
              <p>EduVoice AI Agent Counselor</p>
            </div>

            {/* Dynamic Sound Wave Canvas */}
            <div className="counselor-canvas-wrapper">
              <canvas ref={canvasRef} width="320" height="48" className="counselor-canvas" />
            </div>

            {/* Action Record Trigger */}
            <div>
              {isRecording ? (
                <button 
                  onClick={stopRecording}
                  className="button"
                  style={{ background: 'var(--accent-danger)', color: 'white', borderRadius: '24px' }}
                >
                  Stop Speaking
                </button>
              ) : (
                <button 
                  onClick={startRecording}
                  disabled={appState === 'processing'}
                  className="button"
                  style={{ background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-violet) 100%)', color: 'white', borderRadius: '24px' }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 20 20" style={{ marginRight: '6px' }}>
                    <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7 7 0 005.93 6.93V17H7a1 1 0 100 2h6a1 1 0 100-2h-2v-2.07z" clipRule="evenodd" />
                  </svg>
                  Press to Speak
                </button>
              )}
            </div>
          </div>

          {/* Student Profile Intake HUD */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 className="profile-hud-title">
              <svg xmlns="http://www.w3.org/2000/svg" className="profile-hud-icon" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
              Student Profile HUD
            </h3>
            
            <div className="profile-form-grid">
              <div>
                <label className="profile-label">Name</label>
                <input 
                  type="text" 
                  value={profile.name} 
                  placeholder="Not set yet" 
                  onChange={(e) => handlePrefChange('name', e.target.value)}
                  className="input-field"
                  style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                />
              </div>

              <div className="profile-row-2col">
                <div>
                  <label className="profile-label">Cutoff Score</label>
                  <input 
                    type="number" 
                    step="0.01"
                    min="0"
                    max="200"
                    value={profile.marks} 
                    placeholder="e.g. 185" 
                    onChange={(e) => handlePrefChange('marks', e.target.value)}
                    className="input-field"
                    style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label className="profile-label">Category</label>
                  <select 
                    value={profile.category} 
                    onChange={(e) => handlePrefChange('category', e.target.value)}
                    className="input-field"
                    style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                  >
                    <option value="OC">OC</option>
                    <option value="BC">BC</option>
                    <option value="BCM">BCM</option>
                    <option value="MBC">MBC</option>
                    <option value="SC">SC</option>
                    <option value="SCA">SCA</option>
                    <option value="ST">ST</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="profile-label">Preferred Location</label>
                <input 
                  type="text" 
                  value={profile.district} 
                  placeholder="e.g., Chennai" 
                  onChange={(e) => handlePrefChange('district', e.target.value)}
                  className="input-field"
                  style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                />
              </div>

              <div className="profile-checkbox-row">
                <span className="profile-checkbox-label">Hostel Required?</span>
                <input 
                  type="checkbox" 
                  checked={profile.needs_hostel} 
                  onChange={(e) => handlePrefChange('needs_hostel', e.target.checked)}
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
              </div>
            </div>
          </div>

        </section>

        {/* WORKSPACE RIGHT PANEL */}
        <section className="main-workspace">
          
          <div className="top-split-layout">
            
            {/* Conversation Window */}
            <div className="chat-log-panel glass-panel">
              <div className="chat-log-header">
                <h3 className="chat-log-title">
                  <svg xmlns="http://www.w3.org/2000/svg" className="chat-log-title-icon" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                  </svg>
                  Counseling Chat Log
                </h3>

                <div className="feedback-buttons">
                  <button onClick={() => handleSaveFeedback('helpful')} className="feedback-btn" title="Mark helpful">👍</button>
                  <button onClick={() => handleSaveFeedback('not_helpful')} className="feedback-btn" title="Mark unhelpful">👎</button>
                </div>
              </div>

              {/* Messages View */}
              <div className="chat-messages-container">
                {messages.map((msg, index) => (
                  <div key={index} className={`message-wrapper ${msg.role === 'user' ? 'user' : 'assistant'}`}>
                    <div className={`message-bubble ${msg.role === 'user' ? 'user' : 'assistant'}`}>
                      {msg.content}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Text Form Input */}
              <form onSubmit={sendTextInteraction} className="chat-input-form">
                <input 
                  type="text" 
                  value={textInput} 
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Type a message in Tamil/English/Tanglish..."
                  className="input-field"
                  disabled={appState === 'processing'}
                />
                <button 
                  type="submit" 
                  disabled={!textInput.trim() || appState === 'processing'}
                  className="button"
                  style={{ background: 'var(--accent-primary)', color: 'white', padding: '10px 20px' }}
                >
                  Send
                </button>
              </form>
            </div>

            {/* TNEA Timeline HUD */}
            <div className="timeline-card glass-panel">
              <h3 className="timeline-title">
                <svg xmlns="http://www.w3.org/2000/svg" className="timeline-title-icon" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                </svg>
                TNEA 2026 Timeline
              </h3>
              
              <div className="timeline-steps">
                <div className="timeline-step">
                  <div className="timeline-step-line" />
                  <div className="timeline-step-indicator completed">✓</div>
                  <div className="timeline-step-info">
                    <h4>Registration & Upload</h4>
                    <p>May 4 - June 4, 2026</p>
                  </div>
                </div>

                <div className="timeline-step">
                  <div className="timeline-step-line" />
                  <div className="timeline-step-indicator active">2</div>
                  <div className="timeline-step-info">
                    <h4>Verification</h4>
                    <p>June 6 - June 20, 2026</p>
                  </div>
                </div>

                <div className="timeline-step">
                  <div className="timeline-step-line" />
                  <div className="timeline-step-indicator pending">3</div>
                  <div className="timeline-step-info">
                    <h4>Rank List Release</h4>
                    <p>July 2, 2026</p>
                  </div>
                </div>

                <div className="timeline-step">
                  <div className="timeline-step-indicator pending">4</div>
                  <div className="timeline-step-info">
                    <h4>Online Choice Filling</h4>
                    <p>July - August 2026</p>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* College Recommendations Deck */}
          <div className="recommendations-section glass-panel">
            <div className="recommendations-header">
              <div className="recommendations-titles">
                <h2>Recommended College Match Options</h2>
                <p>Sorted by TNEA cutoff ranks and placements</p>
              </div>

              <div className="budget-filter-group">
                <span className="budget-filter-label">Max Budget:</span>
                <select 
                  value={profile.max_budget}
                  onChange={(e) => handlePrefChange('max_budget', e.target.value)}
                  className="input-field"
                  style={{ padding: '6px 12px', fontSize: '0.75rem', width: '130px' }}
                >
                  <option value="">No Limit</option>
                  <option value="60000">Govt Fees (&lt; 60k)</option>
                  <option value="130000">1.3 Lakhs</option>
                  <option value="150000">1.5 Lakhs</option>
                </select>
              </div>
            </div>

            {/* Recommendations Grid */}
            {recommendations.length === 0 ? (
              <div className="empty-recs-box">
                Please set your cutoff score in the Student Profile HUD to view matching colleges.
              </div>
            ) : (
              <div className="recommendations-grid">
                {recommendations.slice(0, 6).map((item, index) => {
                  const chanceStyle = 
                    item.chance === 'Safe' ? 'badge-success' :
                    item.chance.includes('Target') ? 'badge-primary' :
                    item.chance === 'Reach' ? 'badge-warning' : 'badge-danger';
                  
                  return (
                    <div 
                      key={index} 
                      onClick={() => setSelectedCollege(item)}
                      className="college-card glass-panel-interactive"
                    >
                      <div>
                        <div className="college-card-header">
                          <span className={`badge ${chanceStyle}`}>{item.chance} ({item.chancePercentage}%)</span>
                          {item.nirf_rank && (
                            <span className="badge badge-primary" style={{ fontSize: '0.65rem', textTransform: 'none' }}>NIRF #{item.nirf_rank}</span>
                          )}
                        </div>

                        <h4 className="college-card-title">{item.college_name}</h4>
                        <div className="college-card-location">
                          <svg xmlns="http://www.w3.org/2000/svg" className="college-card-location-icon" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                          </svg>
                          {item.college_city}, {item.college_district}
                        </div>
                        
                        <div className="college-card-course">
                          {item.course_name}
                        </div>
                      </div>

                      <div className="college-card-details">
                        <div className="college-card-row">
                          <span>Tuition Fee:</span>
                          <span className="college-card-row-value">₹{item.annual_fee?.toLocaleString()}</span>
                        </div>
                        <div className="college-card-row">
                          <span>Placement Rate:</span>
                          <span className="college-card-row-value success">{item.placement_percentage}%</span>
                        </div>
                        <div className="college-card-row">
                          <span>Median Package:</span>
                          <span className="college-card-row-value cyan">₹{item.median_salary} LPA</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </section>
      </main>

      {/* College Detail Modal Overlay */}
      {selectedCollege && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <button onClick={() => setSelectedCollege(null)} className="modal-close-btn">
              <svg xmlns="http://www.w3.org/2000/svg" className="modal-close-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h3 className="modal-title">{selectedCollege.college_name}</h3>
            <p className="modal-location">📍 {selectedCollege.college_city}, {selectedCollege.college_district}</p>

            <div className="modal-grid-info">
              <div>
                <p className="modal-info-item-label">Established Year</p>
                <p className="modal-info-item-value">{selectedCollege.established_year || 'N/A'}</p>
              </div>
              <div>
                <p className="modal-info-item-label">Affiliation & Type</p>
                <p className="modal-info-item-value capitalize">{selectedCollege.college_type} ({selectedCollege.college_affiliation})</p>
              </div>
              <div>
                <p className="modal-info-item-label">Hostel Capacity</p>
                <p className="modal-info-item-value">{selectedCollege.hostel_available ? `${selectedCollege.hostel_capacity} seats` : 'Not available'}</p>
              </div>
              <div>
                <p className="modal-info-item-label">Contact Details</p>
                <p className="modal-info-item-value" style={{ fontSize: '0.72rem' }}>{selectedCollege.contact_phone || 'N/A'}</p>
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <h4 className="modal-section-title">TNEA Cutoff History ({selectedCollege.category} Category)</h4>
              <div className="modal-cutoffs-row">
                <div className="cutoff-box">
                  <p className="cutoff-box-label">2023 Cutoff</p>
                  <p className="cutoff-box-value">{selectedCollege.cutoff_2023}</p>
                </div>
                <div className="cutoff-box">
                  <p className="cutoff-box-label">2024 Cutoff</p>
                  <p className="cutoff-box-value">{selectedCollege.cutoff_2024}</p>
                </div>
                <div className="cutoff-box highlight">
                  <p className="cutoff-box-label">2025 Cutoff (Target)</p>
                  <p className="cutoff-box-value">{selectedCollege.cutoff_2025}</p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="modal-section-title">Placements Stats ({selectedCollege.course_name})</h4>
              <div className="modal-placements-stats">
                <div className="modal-placements-row">
                  <span>Highest Salary:</span>
                  <span className="modal-placements-row-value">₹{selectedCollege.highest_salary} LPA</span>
                </div>
                <div className="modal-placements-row">
                  <span>Median Salary:</span>
                  <span className="modal-placements-row-value">₹{selectedCollege.median_salary} LPA</span>
                </div>
                <div className="modal-placements-row">
                  <span>Top Recruiters:</span>
                  <span className="modal-placements-row-value" style={{ color: 'var(--accent-secondary)' }}>{selectedCollege.top_recruiters.join(', ')}</span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              {selectedCollege.website && (
                <a 
                  href={selectedCollege.website} 
                  target="_blank" 
                  rel="noreferrer"
                  className="modal-btn-link"
                >
                  <button className="button" style={{ background: 'rgba(255,255,255,0.04)', color: 'white' }}>Visit Website</button>
                </a>
              )}
              <button 
                onClick={() => setSelectedCollege(null)}
                className="button"
                style={{ background: 'var(--accent-primary)', color: 'white' }}
              >
                Close Details
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
