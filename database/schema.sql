-- EduVoice AI - Database Schema

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, -- UUID string
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  email TEXT,
  language_preference TEXT DEFAULT 'english', -- 'tamil', 'english', 'tanglish'
  marks_obtained INTEGER,
  marks_expected INTEGER,
  community_category TEXT DEFAULT 'OC', -- 'OC', 'BC', 'BCM', 'MBC', 'SC', 'SCA', 'ST'
  district TEXT,
  needs_hostel INTEGER DEFAULT 0, -- Boolean 0/1
  budget_range TEXT, -- '0-3L', '3-5L', '5L+'
  preferred_courses TEXT, -- JSON array of course names e.g., '["Computer Science", "Information Technology"]'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_session DATETIME
);

-- Colleges Table
CREATE TABLE IF NOT EXISTS colleges (
  id TEXT PRIMARY KEY, -- UUID string
  name TEXT UNIQUE NOT NULL,
  type TEXT, -- 'government', 'private', 'autonomous', 'government-aided'
  affiliation TEXT, -- 'Anna University', 'standalone', 'deemed'
  district TEXT NOT NULL,
  city TEXT,
  established_year INTEGER,
  nba_accredited INTEGER DEFAULT 0, -- Boolean 0/1
  nirf_rank INTEGER,
  hostel_available INTEGER DEFAULT 0, -- Boolean 0/1
  hostel_capacity INTEGER,
  website TEXT,
  contact_phone TEXT,
  contact_email TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Courses Table
CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY, -- UUID string
  college_id TEXT NOT NULL,
  course_name TEXT NOT NULL, -- e.g. 'Computer Science & Engineering', 'Information Technology'
  course_type TEXT NOT NULL, -- 'engineering', 'arts', 'science', 'polytechnic'
  duration INTEGER DEFAULT 4, -- years
  seats_available INTEGER,
  annual_fee REAL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE
);

-- Cutoffs Table
CREATE TABLE IF NOT EXISTS cutoffs (
  id TEXT PRIMARY KEY, -- UUID string
  college_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  category TEXT NOT NULL, -- 'OC', 'BC', 'BCM', 'MBC', 'SC', 'SCA', 'ST'
  cutoff_2023 REAL,
  cutoff_2024 REAL,
  cutoff_2025 REAL, -- projected/opening cutoff
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- Placements Table
CREATE TABLE IF NOT EXISTS placements (
  id TEXT PRIMARY KEY, -- UUID string
  college_id TEXT NOT NULL,
  course_id TEXT, -- Nullable if general college level
  total_students INTEGER,
  placed_students INTEGER,
  placement_percentage REAL,
  average_salary REAL,
  highest_salary REAL,
  median_salary REAL,
  top_recruiters TEXT, -- JSON array of companies
  year INTEGER,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- Scholarships Table
CREATE TABLE IF NOT EXISTS scholarships (
  id TEXT PRIMARY KEY, -- UUID string
  college_id TEXT NOT NULL,
  scholarship_name TEXT NOT NULL,
  eligibility_criteria TEXT,
  category TEXT, -- 'merit', 'need-based', 'reserved'
  amount REAL,
  application_deadline TEXT,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE
);

-- User Conversations (Audit & Learning)
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY, -- UUID string
  user_id TEXT NOT NULL,
  conversation_log TEXT, -- JSON representation of Q&A history
  recommendations_given TEXT, -- JSON representation of recommended college IDs/Names
  user_feedback TEXT, -- 'helpful', 'not_helpful', 'neutral'
  duration_minutes INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
