/**
 * Explainable Skill Matching Engine
 * 
 * Computes deterministic, rule-based overlap between a user's skills and a project's required skills.
 * Formula: Match Percentage = (Matched Required Skills / Total Unique Required Skills) * 100
 */

function normalizeSkillName(name) {
  return String(name || '').trim().toLowerCase();
}

/**
 * Calculates skill overlap between candidate/user skills and project required skills.
 * @param {Array<{id: number, name: string}>} userSkills 
 * @param {Array<{id: number, name: string}>} projectRequiredSkills 
 * @returns {{ matchPercentage: number, matchedSkills: Array, missingSkills: Array, totalRequired: number, matchedCount: number }}
 */
function calculateSkillOverlap(userSkills = [], projectRequiredSkills = []) {
  if (!projectRequiredSkills || projectRequiredSkills.length === 0) {
    return {
      matchPercentage: 0,
      matchedSkills: [],
      missingSkills: [],
      totalRequired: 0,
      matchedCount: 0,
    };
  }

  // Create lookup set with normalized skill names and IDs
  const userSkillMap = new Map();
  userSkills.forEach(s => {
    userSkillMap.set(normalizeSkillName(s.name), s);
  });

  const matchedSkills = [];
  const missingSkills = [];

  projectRequiredSkills.forEach(reqSkill => {
    const normalized = normalizeSkillName(reqSkill.name);
    if (userSkillMap.has(normalized)) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  });

  const totalRequired = projectRequiredSkills.length;
  const matchedCount = matchedSkills.length;
  const matchPercentage = Math.round((matchedCount / totalRequired) * 100);

  return {
    matchPercentage,
    matchedSkills,
    missingSkills,
    totalRequired,
    matchedCount,
  };
}

module.exports = {
  normalizeSkillName,
  calculateSkillOverlap,
};
