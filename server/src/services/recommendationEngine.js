const db = require('../db');

/**
 * Generates personalized college and course recommendations based on user marks, category, location, and other preferences.
 * 
 * @param {Object} preferences
 * @param {number} preferences.marks - User's cutoff marks (0 to 200)
 * @param {string} preferences.category - TNEA category (OC, BC, BCM, MBC, SC, SCA, ST)
 * @param {string} [preferences.district] - Preferred district (e.g., 'Chennai', 'Coimbatore')
 * @param {Array<string>} [preferences.preferred_courses] - List of preferred course codes ('cse', 'it', 'ece', 'eee', 'mech')
 * @param {boolean} [preferences.hostel_needed] - If hostel accommodation is required
 * @param {number} [preferences.max_budget] - Maximum annual tuition fee
 */
async function generateRecommendations(preferences) {
  const {
    marks,
    category = 'OC',
    district,
    preferred_courses,
    hostel_needed,
    max_budget
  } = preferences;

  if (marks === undefined || marks === null) {
    throw new Error('Marks (cutoff score) is required for recommendations');
  }

  // Base SQL query to fetch cutoffs joined with college, course, and placement details
  let sql = `
    SELECT 
      co.id as college_id,
      co.name as college_name,
      co.type as college_type,
      co.affiliation as college_affiliation,
      co.district as college_district,
      co.city as college_city,
      co.nba_accredited,
      co.nirf_rank,
      co.hostel_available,
      co.website,
      co.contact_phone,
      co.contact_email,
      c.id as course_id,
      c.course_name,
      c.course_type,
      c.seats_available,
      c.annual_fee,
      cu.cutoff_2023,
      cu.cutoff_2024,
      cu.cutoff_2025,
      p.placement_percentage,
      p.average_salary,
      p.highest_salary,
      p.median_salary,
      p.top_recruiters
    FROM cutoffs cu
    JOIN colleges co ON cu.college_id = co.id
    JOIN courses c ON cu.course_id = c.id
    LEFT JOIN placements p ON p.course_id = c.id AND p.college_id = co.id AND p.year = 2025
    WHERE cu.category = ?
  `;

  const params = [category];

  // Retrieve all records for the category
  const allCutoffs = await db.query(sql, params);

  // Apply filters and scoring in JS
  let recommendations = allCutoffs.map(item => {
    // Determine admission chance/probability based on 2025 cutoff
    const diff = marks - item.cutoff_2025;
    let chance = 'Unlikely';
    let chancePercentage = 0;

    if (diff >= 3) {
      chance = 'Safe'; // Cutoff is well below student marks
      chancePercentage = Math.min(100, Math.round(95 + (diff - 3) * 0.5));
    } else if (diff >= 0) {
      chance = 'Target (High)'; // Borderline but above cutoff
      chancePercentage = Math.round(80 + diff * 5);
    } else if (diff >= -3) {
      chance = 'Target (Low)'; // Borderline but below cutoff
      chancePercentage = Math.round(50 + (diff + 3) * 10);
    } else if (diff >= -8) {
      chance = 'Reach'; // Ambitious option
      chancePercentage = Math.round(15 + (diff + 8) * 7);
    } else {
      chance = 'Unlikely';
      chancePercentage = Math.round(Math.max(2, 10 + diff));
    }

    // Top recruiters parser
    let recruiters = [];
    if (item.top_recruiters) {
      try {
        recruiters = JSON.parse(item.top_recruiters);
      } catch (e) {
        recruiters = [];
      }
    }

    return {
      ...item,
      top_recruiters: recruiters,
      diff,
      chance,
      chancePercentage
    };
  });

  // Apply filter options:
  // 1. District
  if (district && district.trim() !== '') {
    const distLower = district.toLowerCase().trim();
    recommendations = recommendations.filter(item => 
      item.college_district.toLowerCase().includes(distLower) ||
      item.college_city.toLowerCase().includes(distLower)
    );
  }

  // 2. Preferred Courses
  if (preferred_courses && Array.isArray(preferred_courses) && preferred_courses.length > 0) {
    // Map of common course codes to matches in course names
    const courseMap = {
      cse: ['computer science', 'cse'],
      it: ['information technology', 'it', 'information tech'],
      ece: ['electronics', 'ece'],
      eee: ['electrical', 'eee'],
      mech: ['mechanical', 'mech']
    };

    recommendations = recommendations.filter(item => {
      return preferred_courses.some(prefCode => {
        const keywords = courseMap[prefCode.toLowerCase()];
        if (!keywords) return false;
        return keywords.some(keyword => 
          item.course_name.toLowerCase().includes(keyword)
        );
      });
    });
  }

  // 3. Hostel Available
  if (hostel_needed) {
    recommendations = recommendations.filter(item => item.hostel_available === 1);
  }

  // 4. Budget
  if (max_budget && !isNaN(max_budget)) {
    recommendations = recommendations.filter(item => item.annual_fee <= max_budget);
  }

  // Sort logic:
  // Sort primarily by:
  // - High chance percentage (Safe/Target options are prioritized)
  // - Then by NIRF Rank (lower rank is better, null ranks sent to end)
  // - Then by placement percentage (higher is better)
  recommendations.sort((a, b) => {
    // Put Target and Safe options before Reach and Unlikely
    // Group categories: Safe/Target (>= 50%), Reach (15-49%), Unlikely (< 15%)
    const groupA = a.chancePercentage >= 50 ? 2 : a.chancePercentage >= 15 ? 1 : 0;
    const groupB = b.chancePercentage >= 50 ? 2 : b.chancePercentage >= 15 ? 1 : 0;
    
    if (groupA !== groupB) {
      return groupB - groupA; // higher group first
    }

    // Within same group, sort by NIRF Rank (ascending) if available
    const rankA = a.nirf_rank || 999;
    const rankB = b.nirf_rank || 999;
    if (rankA !== rankB) {
      return rankA - rankB;
    }

    // Fallback to placement percentage (descending)
    const placeA = a.placement_percentage || 0;
    const placeB = b.placement_percentage || 0;
    return placeB - placeA;
  });

  return recommendations;
}

module.exports = {
  generateRecommendations
};
