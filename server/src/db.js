const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const isPostgres = !!process.env.DATABASE_URL;
let pgPool = null;

// Paths for JSON files
const dataDir = path.join(__dirname, '../../database/data');
const collegesPath = path.join(dataDir, 'colleges.json');
const coursesPath = path.join(dataDir, 'courses.json');
const cutoffsPath = path.join(dataDir, 'cutoffs.json');
const placementsPath = path.join(dataDir, 'placements.json');
const scholarshipsPath = path.join(dataDir, 'scholarships.json');
const conversationsPath = path.join(dataDir, 'conversations.json');

// Read helpers
function loadJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    console.error(`Error loading JSON file: ${filePath}`, e);
    return [];
  }
}

if (isPostgres) {
  console.log('DATABASE_URL found. Initializing PostgreSQL pool...');
  const { Pool } = require('pg');
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
} else {
  console.log('No DATABASE_URL found. Initializing pure JS JSON database fallback...');
  // Ensure database folder exists
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    // Save blank lists if missing
    fs.writeFileSync(collegesPath, '[]');
    fs.writeFileSync(coursesPath, '[]');
    fs.writeFileSync(cutoffsPath, '[]');
    fs.writeFileSync(placementsPath, '[]');
    fs.writeFileSync(scholarshipsPath, '[]');
    fs.writeFileSync(conversationsPath, '[]');
  }
}

/**
 * Runs a query and returns all matching rows (simulates SQL in JS when using JSON fallback)
 */
async function query(sql, params = []) {
  if (isPostgres) {
    let index = 1;
    const pgSql = sql.replace(/\?/g, () => `$${index++}`);
    const result = await pgPool.query(pgSql, params);
    return result.rows;
  }

  // Pure JS Database Mocking based on query pattern matching
  const sqlTrimmed = sql.trim().replace(/\s+/g, ' ');

  // 1. COUNT colleges
  if (/SELECT COUNT\(\*\) as count FROM colleges/i.test(sqlTrimmed)) {
    const colleges = loadJson(collegesPath);
    return [{ count: colleges.length }];
  }

  // 2. Complex Cutoff search with joins
  if (/FROM cutoffs cu/i.test(sqlTrimmed)) {
    const category = params[0];
    const cutoffs = loadJson(cutoffsPath);
    const colleges = loadJson(collegesPath);
    const courses = loadJson(coursesPath);
    const placements = loadJson(placementsPath);

    const filteredCutoffs = cutoffs.filter(cu => cu.category === category);
    const result = [];

    for (const cu of filteredCutoffs) {
      const co = colleges.find(c => c.id === cu.college_id);
      const c = courses.find(cr => cr.id === cu.course_id);
      if (!co || !c) continue;

      const p = placements.find(pl => pl.course_id === cu.course_id && pl.college_id === cu.college_id && pl.year === 2025);

      result.push({
        college_id: co.id,
        college_name: co.name,
        college_type: co.type,
        college_affiliation: co.affiliation,
        college_district: co.district,
        college_city: co.city,
        nba_accredited: co.nba_accredited,
        nirf_rank: co.nirf_rank,
        hostel_available: co.hostel_available,
        website: co.website,
        contact_phone: co.contact_phone,
        contact_email: co.contact_email,
        course_id: c.id,
        course_name: c.course_name,
        course_type: c.course_type,
        seats_available: c.seats_available,
        annual_fee: c.annual_fee,
        cutoff_2023: cu.cutoff_2023,
        cutoff_2024: cu.cutoff_2024,
        cutoff_2025: cu.cutoff_2025,
        placement_percentage: p ? p.placement_percentage : 0,
        average_salary: p ? p.average_salary : 0,
        highest_salary: p ? p.highest_salary : 0,
        median_salary: p ? p.median_salary : 0,
        top_recruiters: p ? p.top_recruiters : '[]'
      });
    }
    return result;
  }

  // 3. Courses list by college_id
  if (/FROM courses c/i.test(sqlTrimmed) && /c\.college_id = \?/i.test(sqlTrimmed)) {
    const collegeId = params[0];
    const courses = loadJson(coursesPath);
    const placements = loadJson(placementsPath);

    const collegeCourses = courses.filter(c => c.college_id === collegeId);
    return collegeCourses.map(c => {
      const p = placements.find(pl => pl.course_id === c.id && pl.college_id === collegeId);
      return {
        ...c,
        placement_percentage: p ? p.placement_percentage : 0,
        median_salary: p ? p.median_salary : 0,
        highest_salary: p ? p.highest_salary : 0
      };
    });
  }

  // 4. Placements list by college_id
  if (/FROM placements p/i.test(sqlTrimmed) && /p\.college_id = \?/i.test(sqlTrimmed)) {
    const collegeId = params[0];
    const placements = loadJson(placementsPath);
    const courses = loadJson(coursesPath);

    const collegePlacements = placements.filter(p => p.college_id === collegeId);
    const result = collegePlacements.map(p => {
      const c = courses.find(cr => cr.id === p.course_id);
      return {
        course_name: c ? c.course_name : 'Unknown Course',
        placement_percentage: p.placement_percentage,
        median_salary: p.median_salary,
        highest_salary: p.highest_salary,
        top_recruiters: p.top_recruiters
      };
    });

    // Sort by median salary DESC
    result.sort((a, b) => b.median_salary - a.median_salary);
    return result;
  }

  // 5. Scholarships by college_id
  if (/FROM scholarships/i.test(sqlTrimmed) && /college_id = \?/i.test(sqlTrimmed)) {
    const collegeId = params[0];
    const scholarships = loadJson(scholarshipsPath);
    return scholarships.filter(s => s.college_id === collegeId);
  }

  // 6. Colleges List with filters
  if (/SELECT \* FROM colleges/i.test(sqlTrimmed)) {
    let colleges = loadJson(collegesPath);
    
    // Check if we have WHERE filters
    if (sqlTrimmed.includes('WHERE')) {
      // district filter
      if (sqlTrimmed.includes('district LIKE') && sqlTrimmed.includes('type =')) {
        const districtVal = params[0].replace(/%/g, '').toLowerCase();
        const typeVal = params[1];
        colleges = colleges.filter(c => c.district.toLowerCase().includes(districtVal) && c.type === typeVal);
      } else if (sqlTrimmed.includes('district LIKE')) {
        const districtVal = params[0].replace(/%/g, '').toLowerCase();
        colleges = colleges.filter(c => c.district.toLowerCase().includes(districtVal));
      } else if (sqlTrimmed.includes('type =')) {
        const typeVal = params[0];
        colleges = colleges.filter(c => c.type === typeVal);
      }
    }
    
    // Sort
    colleges.sort((a, b) => {
      const rankA = a.nirf_rank || 999;
      const rankB = b.nirf_rank || 999;
      if (rankA !== rankB) return rankA - rankB;
      return a.name.localeCompare(b.name);
    });

    return colleges;
  }

  console.log(`Unsupported SELECT statement fallback returning empty array: "${sqlTrimmed}"`);
  return [];
}

/**
 * Runs a query and returns the first matching row
 */
async function get(sql, params = []) {
  if (isPostgres) {
    let index = 1;
    const pgSql = sql.replace(/\?/g, () => `$${index++}`);
    const result = await pgPool.query(pgSql, params);
    return result.rows[0] || null;
  }

  const sqlTrimmed = sql.trim().replace(/\s+/g, ' ');

  // 1. COUNT colleges
  if (/SELECT COUNT\(\*\) as count FROM colleges/i.test(sqlTrimmed)) {
    const colleges = loadJson(collegesPath);
    return { count: colleges.length };
  }

  // 2. College detail by ID
  if (/SELECT \* FROM colleges WHERE id = \?/i.test(sqlTrimmed)) {
    const id = params[0];
    const colleges = loadJson(collegesPath);
    return colleges.find(c => c.id === id) || null;
  }

  // 3. College name search by id LIKE
  if (/SELECT name, id FROM colleges WHERE id LIKE \?/i.test(sqlTrimmed)) {
    const keyword = params[0].replace(/%/g, '').toLowerCase();
    const colleges = loadJson(collegesPath);
    return colleges.find(c => c.id.toLowerCase().includes(keyword)) || null;
  }

  console.log(`Unsupported GET statement fallback: "${sqlTrimmed}"`);
  return null;
}

/**
 * Executes a command (e.g. insert conversations)
 */
async function run(sql, params = []) {
  if (isPostgres) {
    let index = 1;
    const pgSql = sql.replace(/\?/g, () => `$${index++}`);
    const result = await pgPool.query(pgSql, params);
    return { changes: result.rowCount };
  }

  const sqlTrimmed = sql.trim().replace(/\s+/g, ' ');

  // Insert conversation feedback log
  if (/INSERT INTO conversations/i.test(sqlTrimmed)) {
    const [id, user_id, conversation_log, recommendations_given, user_feedback, duration_minutes] = params;
    const conversations = loadJson(conversationsPath);

    const newRecord = {
      id,
      user_id,
      conversation_log: JSON.parse(conversation_log),
      recommendations_given: JSON.parse(recommendations_given),
      user_feedback,
      duration_minutes,
      created_at: new Date().toISOString()
    };

    conversations.push(newRecord);
    fs.writeFileSync(conversationsPath, JSON.stringify(conversations, null, 2));
    return { changes: 1, lastInsertRowid: id };
  }

  console.log(`Unsupported RUN statement: "${sqlTrimmed}"`);
  return { changes: 0 };
}

module.exports = {
  query,
  get,
  run,
  isPostgres,
  pgPool
};
