const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

console.log(`Writing seed JSON files to: ${dataDir}`);

// Data Arrays
const collegesList = [
  {
    id: 'col_ceg',
    name: 'College of Engineering, Guindy (CEG Campus, Anna University)',
    type: 'government',
    affiliation: 'Anna University',
    district: 'Chennai',
    city: 'Guindy, Chennai',
    established_year: 1794,
    nba_accredited: 1,
    nirf_rank: 13,
    hostel_available: 1,
    hostel_capacity: 3500,
    website: 'https://ceg.annauniv.edu',
    contact_phone: '044-22351723',
    contact_email: 'dean@ceg.annauniv.edu'
  },
  {
    id: 'col_mit',
    name: 'Madras Institute of Technology (MIT Campus, Anna University)',
    type: 'government',
    affiliation: 'Anna University',
    district: 'Chennai',
    city: 'Chromepet, Chennai',
    established_year: 1949,
    nba_accredited: 1,
    nirf_rank: 20,
    hostel_available: 1,
    hostel_capacity: 2000,
    website: 'https://mitindia.edu',
    contact_phone: '044-22516002',
    contact_email: 'dean@mitindia.edu'
  },
  {
    id: 'col_psg',
    name: 'PSG College of Technology',
    type: 'autonomous',
    affiliation: 'Anna University',
    district: 'Coimbatore',
    city: 'Peelamedu, Coimbatore',
    established_year: 1951,
    nba_accredited: 1,
    nirf_rank: 30,
    hostel_available: 1,
    hostel_capacity: 2500,
    website: 'https://www.psgtech.edu',
    contact_phone: '0422-2572177',
    contact_email: 'principal@psgtech.ac.in'
  },
  {
    id: 'col_ssn',
    name: 'Sri Sivasubramaniya Nadar (SSN) College of Engineering',
    type: 'autonomous',
    affiliation: 'Anna University',
    district: 'Chennai',
    city: 'Kalavakkam, Old Mahabalipuram Road',
    established_year: 1996,
    nba_accredited: 1,
    nirf_rank: 45,
    hostel_available: 1,
    hostel_capacity: 2200,
    website: 'https://www.ssn.edu.in',
    contact_phone: '044-27469700',
    contact_email: 'info@ssn.edu.in'
  },
  {
    id: 'col_tce',
    name: 'Thiagarajar College of Engineering (TCE)',
    type: 'government-aided',
    affiliation: 'Anna University',
    district: 'Madurai',
    city: 'Thiruparankundram, Madurai',
    established_year: 1957,
    nba_accredited: 1,
    nirf_rank: 52,
    hostel_available: 1,
    hostel_capacity: 1800,
    website: 'https://www.tce.edu',
    contact_phone: '0452-2482240',
    contact_email: 'principal@tce.edu'
  },
  {
    id: 'col_cit_cbe',
    name: 'Coimbatore Institute of Technology (CIT)',
    type: 'government-aided',
    affiliation: 'Anna University',
    district: 'Coimbatore',
    city: 'Civil Aerodrome Post, Coimbatore',
    established_year: 1956,
    nba_accredited: 1,
    nirf_rank: 57,
    hostel_available: 1,
    hostel_capacity: 1600,
    website: 'https://www.cit.edu.in',
    contact_phone: '0422-2574071',
    contact_email: 'principal@cit.edu.in'
  },
  {
    id: 'col_gct_cbe',
    name: 'Government College of Technology (GCT)',
    type: 'government',
    affiliation: 'Anna University',
    district: 'Coimbatore',
    city: 'Thadagam Road, Coimbatore',
    established_year: 1945,
    nba_accredited: 1,
    nirf_rank: 90,
    hostel_available: 1,
    hostel_capacity: 1200,
    website: 'https://gct.ac.in',
    contact_phone: '0422-2432221',
    contact_email: 'principal@gct.ac.in'
  },
  {
    id: 'col_kct',
    name: 'Kumaraguru College of Technology (KCT)',
    type: 'autonomous',
    affiliation: 'Anna University',
    district: 'Coimbatore',
    city: 'Chinnavedampatti, Coimbatore',
    established_year: 1984,
    nba_accredited: 1,
    nirf_rank: 75,
    hostel_available: 1,
    hostel_capacity: 2000,
    website: 'https://www.kct.ac.in',
    contact_phone: '0422-2661100',
    contact_email: 'info@kct.ac.in'
  },
  {
    id: 'col_cit_chn',
    name: 'Chennai Institute of Technology (CIT Chennai)',
    type: 'autonomous',
    affiliation: 'Anna University',
    district: 'Chennai',
    city: 'Kundrathur, Chennai',
    established_year: 2010,
    nba_accredited: 1,
    nirf_rank: 80,
    hostel_available: 1,
    hostel_capacity: 1500,
    website: 'https://www.citchennai.edu.in',
    contact_phone: '044-71119111',
    contact_email: 'info@citchennai.net'
  },
  {
    id: 'col_rec',
    name: 'Rajalakshmi Engineering College (REC)',
    type: 'autonomous',
    affiliation: 'Anna University',
    district: 'Chennai',
    city: 'Thandalam, Chennai',
    established_year: 1997,
    nba_accredited: 1,
    nirf_rank: 86,
    hostel_available: 1,
    hostel_capacity: 1800,
    website: 'https://www.rajalakshmi.org',
    contact_phone: '044-67181111',
    contact_email: 'admin@rajalakshmi.edu.in'
  },
  {
    id: 'col_mepco',
    name: 'Mepco Schlenk Engineering College',
    type: 'autonomous',
    affiliation: 'Anna University',
    district: 'Virudhunagar',
    city: 'Sivakasi',
    established_year: 1984,
    nba_accredited: 1,
    nirf_rank: 101,
    hostel_available: 1,
    hostel_capacity: 1500,
    website: 'https://www.mepcoeng.ac.in',
    contact_phone: '04562-235000',
    contact_email: 'mepco@mepcoeng.ac.in'
  },
  {
    id: 'col_svce',
    name: 'Sri Venkateswara College of Engineering (SVCE)',
    type: 'autonomous',
    affiliation: 'Anna University',
    district: 'Kanchipuram',
    city: 'Sriperumbudur',
    established_year: 1985,
    nba_accredited: 1,
    nirf_rank: 110,
    hostel_available: 1,
    hostel_capacity: 1600,
    website: 'https://www.svce.ac.in',
    contact_phone: '044-27152000',
    contact_email: 'academics@svce.ac.in'
  },
  {
    id: 'col_sairam',
    name: 'Sri Sai Ram Engineering College',
    type: 'autonomous',
    affiliation: 'Anna University',
    district: 'Chennai',
    city: 'West Tambaram, Chennai',
    established_year: 1995,
    nba_accredited: 1,
    nirf_rank: 105,
    hostel_available: 1,
    hostel_capacity: 1400,
    website: 'https://sairam.edu.in',
    contact_phone: '044-22512222',
    contact_email: 'sairam@sairam.edu.in'
  },
  {
    id: 'col_gct_tanjore',
    name: 'Government College of Engineering, Sengipatti',
    type: 'government',
    affiliation: 'Anna University',
    district: 'Thanjavur',
    city: 'Sengipatti, Thanjavur',
    established_year: 2013,
    nba_accredited: 0,
    nirf_rank: 201,
    hostel_available: 1,
    hostel_capacity: 800,
    website: 'https://gcetj.edu.in',
    contact_phone: '04362-221112',
    contact_email: 'gcesengipatti@gmail.com'
  },
  {
    id: 'col_sastra',
    name: 'SASTRA Deemed University',
    type: 'private',
    affiliation: 'standalone',
    district: 'Thanjavur',
    city: 'Tirumalaisamudram, Thanjavur',
    established_year: 1984,
    nba_accredited: 1,
    nirf_rank: 24,
    hostel_available: 1,
    hostel_capacity: 5000,
    website: 'https://www.sastra.edu',
    contact_phone: '04362-264010',
    contact_email: 'admissions@sastra.edu'
  }
];

const courseSpecs = [
  { code: 'cse', name: 'B.E. Computer Science & Engineering', feeGov: 55000, feePrivate: 150000 },
  { code: 'it', name: 'B.Tech. Information Technology', feeGov: 55000, feePrivate: 145000 },
  { code: 'ece', name: 'B.E. Electronics & Communication Engineering', feeGov: 50000, feePrivate: 135000 },
  { code: 'eee', name: 'B.E. Electrical & Electronics Engineering', feeGov: 48000, feePrivate: 125000 },
  { code: 'mech', name: 'B.E. Mechanical Engineering', feeGov: 45000, feePrivate: 110000 }
];

const collegeCutoffTiers = {
  col_ceg: { base: 199.5 },
  col_mit: { base: 198.5 },
  col_psg: { base: 198.5 },
  col_ssn: { base: 198.0 },
  col_tce: { base: 198.0 },
  col_cit_cbe: { base: 196.5 },
  col_gct_cbe: { base: 195.5 },
  col_sastra: { base: 194.0 },
  col_kct: { base: 194.0 },
  col_cit_chn: { base: 193.0 },
  col_rec: { base: 192.5 },
  col_svce: { base: 192.0 },
  col_mepco: { base: 185.0 },
  col_sairam: { base: 185.0 },
  col_gct_tanjore: { base: 175.0 }
};

const courseModifiers = {
  cse: 0,
  it: -1.5,
  ece: -2.0,
  eee: -4.5,
  mech: -11.0
};

const collegeBaseSalaries = {
  col_ceg: 8.5,
  col_mit: 6.5,
  col_psg: 8.8,
  col_ssn: 10.5,
  col_tce: 7.2,
  col_cit_cbe: 6.8,
  col_gct_cbe: 6.2,
  col_sastra: 8.0,
  col_kct: 6.0,
  col_cit_chn: 6.2,
  col_rec: 5.8,
  col_svce: 5.8,
  col_mepco: 5.2,
  col_sairam: 5.0,
  col_gct_tanjore: 4.5
};

const collegeHighestSalaries = {
  col_ceg: 45.0,
  col_mit: 36.5,
  col_psg: 56.0,
  col_ssn: 40.0,
  col_tce: 29.0,
  col_cit_cbe: 52.0,
  col_gct_cbe: 20.0,
  col_sastra: 30.0,
  col_kct: 24.0,
  col_cit_chn: 28.0,
  col_rec: 20.0,
  col_svce: 22.0,
  col_mepco: 16.0,
  col_sairam: 18.0,
  col_gct_tanjore: 12.0
};

const categories = ['OC', 'BC', 'BCM', 'MBC', 'SC', 'SCA', 'ST'];
const catDrops = {
  OC: 0,
  BC: 2.5,
  BCM: 4.0,
  MBC: 5.0,
  SC: 14.0,
  SCA: 18.0,
  ST: 22.0
};

const coursesList = [];
const cutoffsList = [];
const placementsList = [];
const scholarshipsList = [];

for (const col of collegesList) {
  const tier = collegeCutoffTiers[col.id] || { base: 170.0 };
  
  courseSpecs.forEach((spec, index) => {
    const courseId = `${col.id}_${spec.code}`;
    const fee = col.type === 'government' || col.type === 'government-aided' ? spec.feeGov : spec.feePrivate;
    
    // 1. Course
    coursesList.push({
      id: courseId,
      college_id: col.id,
      course_name: spec.name,
      course_type: 'engineering',
      duration: 4,
      seats_available: 120 - index * 15,
      annual_fee: fee
    });

    // 2. Cutoffs
    categories.forEach(cat => {
      const drop = catDrops[cat];
      const courseRankModifier = courseModifiers[spec.code] || 0; 
      const baseOc = tier.base + courseRankModifier;
      
      const cutoff_2025 = Math.max(80, parseFloat((baseOc - drop).toFixed(2)));
      const cutoff_2024 = Math.max(80, parseFloat((baseOc - drop - (Math.random() * 1.5 - 0.75)).toFixed(2)));
      const cutoff_2023 = Math.max(80, parseFloat((baseOc - drop - (Math.random() * 2.5 - 1.25)).toFixed(2)));

      cutoffsList.push({
        id: `${courseId}_${cat}`,
        college_id: col.id,
        course_id: courseId,
        category: cat,
        cutoff_2023,
        cutoff_2024,
        cutoff_2025
      });
    });

    // 3. Placements
    const baseSalary = collegeBaseSalaries[col.id] || 5.0;
    const courseSalaryModifier = spec.code === 'cse' || spec.code === 'it' ? 1.2 : spec.code === 'ece' ? 1.05 : spec.code === 'eee' ? 0.9 : 0.75;
    const medianSalary = parseFloat((baseSalary * courseSalaryModifier).toFixed(2));
    
    const highestSalaryLimit = collegeHighestSalaries[col.id] || 15.0;
    const highestSalary = parseFloat((highestSalaryLimit * (spec.code === 'cse' || spec.code === 'it' ? 1.0 : spec.code === 'ece' ? 0.8 : 0.5)).toFixed(2));
    
    const placementPercentage = Math.min(100, parseFloat((96 - index * 3.5 + (Math.random() * 4 - 2)).toFixed(1)));
    const totalStudents = 120 - index * 10;
    const placedStudents = Math.round(totalStudents * (placementPercentage / 100));

    const recruiters = ['Microsoft', 'Amazon', 'Zoho', 'Freshworks', 'TCS', 'Infosys', 'Cognizant', 'Accenture', 'Wipro', 'HCL'];
    const topRecruiters = recruiters.slice(0, 5 + Math.floor(Math.random() * 4));

    placementsList.push({
      id: `${courseId}_placements`,
      college_id: col.id,
      course_id: courseId,
      total_students: totalStudents,
      placed_students: placedStudents,
      placement_percentage: placementPercentage,
      average_salary: medianSalary,
      highest_salary: highestSalary,
      median_salary: medianSalary,
      top_recruiters: JSON.stringify(topRecruiters),
      year: 2025
    });
  });

  // Scholarships
  scholarshipsList.push({
    id: `${col.id}_sc_scholarship`,
    college_id: col.id,
    scholarship_name: 'Post-Matric Scholarship Scheme for SC/ST Students',
    eligibility_criteria: 'SC/ST candidates with family annual income less than ₹2.5 Lakhs.',
    category: 'reserved',
    amount: col.type === 'government' ? 10000 : 75000,
    application_deadline: '2026-10-31',
    description: 'Covers tuition fees and provides maintenance allowance for eligible reserved students.'
  });

  scholarshipsList.push({
    id: `${col.id}_merit_scholarship`,
    college_id: col.id,
    scholarship_name: 'Institution Merit Cum Means Scholarship',
    eligibility_criteria: 'Students with CGPA > 8.5 and family income less than ₹3 Lakhs.',
    category: 'merit',
    amount: 25000,
    application_deadline: '2026-09-15',
    description: 'Awarded to meritorious students who require financial aid.'
  });
}

// Write JSON files
fs.writeFileSync(path.join(dataDir, 'colleges.json'), JSON.stringify(collegesList, null, 2));
fs.writeFileSync(path.join(dataDir, 'courses.json'), JSON.stringify(coursesList, null, 2));
fs.writeFileSync(path.join(dataDir, 'cutoffs.json'), JSON.stringify(cutoffsList, null, 2));
fs.writeFileSync(path.join(dataDir, 'placements.json'), JSON.stringify(placementsList, null, 2));
fs.writeFileSync(path.join(dataDir, 'scholarships.json'), JSON.stringify(scholarshipsList, null, 2));
fs.writeFileSync(path.join(dataDir, 'conversations.json'), JSON.stringify([], null, 2));

console.log('Seed JSON files generated successfully!');
