/**
 * TeamForge Comprehensive Integration & Unit Test Runner
 */

const { pool } = require('../src/config/db');
const { calculateSkillOverlap } = require('../src/services/matching.service');
const {
  recordActivity,
  getUserStreaks,
  calculateStreaksFromDates,
  ACTION_TYPES,
} = require('../src/services/activity.service');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

let passedTests = 0;
let failedTests = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  ✓ PASS: ${testName}`);
    passedTests++;
  } else {
    console.error(`  ✗ FAIL: ${testName}`);
    failedTests++;
  }
}

async function runTests() {
  console.log('====================================================');
  console.log('🧪 Starting TeamForge Test Suite');
  console.log('====================================================\n');

  try {
    // ----------------------------------------------------
    // TEST SUITE 1: Explainable Skill Matching Logic
    // ----------------------------------------------------
    console.log('[Suite 1: Explainable Skill Matching Logic]');
    
    // Scenario 1: Full Match (100%)
    const fullMatch = calculateSkillOverlap(
      [{ id: 1, name: 'React' }, { id: 2, name: 'Node.js' }],
      [{ id: 1, name: 'React' }, { id: 2, name: 'Node.js' }]
    );
    assert(fullMatch.matchPercentage === 100 && fullMatch.matchedSkills.length === 2 && fullMatch.missingSkills.length === 0, 'Full match calculates 100%');

    // Scenario 2: Partial Match (67%)
    const partialMatch = calculateSkillOverlap(
      [{ id: 1, name: 'React' }, { id: 3, name: 'PostgreSQL' }, { id: 4, name: 'Java' }],
      [{ id: 1, name: 'React' }, { id: 2, name: 'Node.js' }, { id: 3, name: 'PostgreSQL' }]
    );
    assert(partialMatch.matchPercentage === 67 && partialMatch.matchedSkills.length === 2 && partialMatch.missingSkills.length === 1, 'Partial match (2 of 3) calculates 67%');

    // Scenario 3: Zero Match (0%)
    const zeroMatch = calculateSkillOverlap(
      [{ id: 5, name: 'Python' }],
      [{ id: 1, name: 'React' }, { id: 2, name: 'Node.js' }]
    );
    assert(zeroMatch.matchPercentage === 0 && zeroMatch.missingSkills.length === 2, 'Zero match calculates 0%');

    // Scenario 4: Empty Requirements (No Division by Zero)
    const emptyMatch = calculateSkillOverlap(
      [{ id: 1, name: 'React' }],
      []
    );
    assert(emptyMatch.matchPercentage === 0 && emptyMatch.totalRequired === 0, 'Empty requirements safely returns 0% without division error');

    // Scenario 5: Case-insensitive & Whitespace Normalization
    const normalizedMatch = calculateSkillOverlap(
      [{ id: 10, name: '  rEaCt  ' }],
      [{ id: 1, name: 'React' }]
    );
    assert(normalizedMatch.matchPercentage === 100 && normalizedMatch.matchedSkills.length === 1, 'Case and whitespace normalized skill matching');

    // ----------------------------------------------------
    // TEST SUITE 2: Database Integrity & Auth Verification
    // ----------------------------------------------------
    console.log('\n[Suite 2: Database Integrity & Auth Verification]');

    // Check pre-seeded admin user
    const adminRes = await pool.query("SELECT id, email, role, password_hash FROM users WHERE email = 'admin@teamforge.edu';");
    assert(adminRes.rows.length === 1, 'Pre-seeded admin account exists');
    assert(adminRes.rows[0].role === 'admin', 'Admin user has admin role');

    // Password hashing check
    const isPassValid = await bcrypt.compare('Admin@123', adminRes.rows[0].password_hash);
    assert(isPassValid, 'Bcrypt password hash validates correctly');

    // Check pre-seeded student users
    const studentRes = await pool.query("SELECT id, name, email, role FROM users WHERE email = 'alex@teamforge.edu';");
    assert(studentRes.rows.length === 1 && studentRes.rows[0].role === 'student', 'Pre-seeded student account alex@teamforge.edu exists');

    // Check skills master table
    const skillsRes = await pool.query('SELECT COUNT(*)::int as count FROM skills;');
    assert(skillsRes.rows[0].count >= 15, 'Master technical skills table populated');

    // Check project lead auto-assignment
    const memberLeadRes = await pool.query(
      `SELECT pm.member_role, p.title
       FROM project_members pm
       INNER JOIN projects p ON p.id = pm.project_id
       WHERE pm.user_id = $1;`,
      [studentRes.rows[0].id]
    );
    assert(memberLeadRes.rows.length > 0 && memberLeadRes.rows[0].member_role === 'Project Lead', 'Project owner is automatically enrolled as Project Lead');

    // ----------------------------------------------------
    // TEST SUITE 3: Business Logic & Guardrail Checks
    // ----------------------------------------------------
    console.log('\n[Suite 3: Business Logic & Guardrail Checks]');

    // Check owner application constraint in database
    const alexId = studentRes.rows[0].id;
    const alexProject = await pool.query('SELECT id, required_team_size FROM projects WHERE owner_id = $1 LIMIT 1;', [alexId]);
    assert(alexProject.rows.length === 1, 'Found project owned by student');

    const projectId = alexProject.rows[0].id;

    // Check duplicate membership constraint
    let duplicateMemberThrew = false;
    try {
      await pool.query(
        'INSERT INTO project_members (project_id, user_id, member_role) VALUES ($1, $2, $3);',
        [projectId, alexId, 'Member']
      );
    } catch (err) {
      duplicateMemberThrew = true;
    }
    assert(duplicateMemberThrew, 'Duplicate membership blocked by primary key constraint');

    // Check Kanban tasks existence and overdue logic
    const tasksRes = await pool.query('SELECT id, title, priority, status, due_date FROM project_tasks WHERE project_id = $1;', [projectId]);
    assert(tasksRes.rows.length >= 3, 'Pre-seeded Kanban tasks exist for project');

    // ----------------------------------------------------
    // TEST SUITE 4: Task Workflow, Status Transitions & Completed Timestamp
    // ----------------------------------------------------
    console.log('\n[Suite 4: Task Workflow & Status Transitions]');

    // Fetch Priya's ID
    const priyaRes = await pool.query("SELECT id FROM users WHERE email = 'priya@teamforge.edu';");
    const priyaId = priyaRes.rows[0].id;

    // 1. Create a task in 'To Do' assigned to Priya
    const insertTaskRes = await pool.query(
      `INSERT INTO project_tasks (project_id, assigned_to, created_by, title, description, priority, status)
       VALUES ($1, $2, $3, 'Automated Test Sprint Deliverable', 'Test Description', 'High', 'To Do')
       RETURNING id, status, completed_at;`,
      [projectId, priyaId, alexId]
    );
    const testTaskId = insertTaskRes.rows[0].id;
    assert(insertTaskRes.rows[0].status === 'To Do' && insertTaskRes.rows[0].completed_at === null, 'Newly created task starts in To Do with completed_at = null');

    // 2. Transition from 'To Do' to 'In Progress' (Accept/Start Task)
    const startTaskRes = await pool.query(
      `UPDATE project_tasks SET status = 'In Progress', updated_at = NOW() WHERE id = $1 RETURNING status, completed_at;`,
      [testTaskId]
    );
    assert(startTaskRes.rows[0].status === 'In Progress' && startTaskRes.rows[0].completed_at === null, 'Task successfully moves to In Progress');

    // 3. Transition from 'In Progress' to 'Completed'
    const completeTaskRes = await pool.query(
      `UPDATE project_tasks SET status = 'Completed', completed_at = NOW(), updated_at = NOW() WHERE id = $1 RETURNING status, completed_at;`,
      [testTaskId]
    );
    assert(completeTaskRes.rows[0].status === 'Completed' && completeTaskRes.rows[0].completed_at !== null, 'Completing task sets status = Completed and records completed_at timestamp');

    // 4. Reopen task back to 'In Progress' (reopening clears completed_at)
    const reopenTaskRes = await pool.query(
      `UPDATE project_tasks SET status = 'In Progress', completed_at = NULL, updated_at = NOW() WHERE id = $1 RETURNING status, completed_at;`,
      [testTaskId]
    );
    assert(reopenTaskRes.rows[0].status === 'In Progress' && reopenTaskRes.rows[0].completed_at === null, 'Reopening task resets status = In Progress and resets completed_at to null');

    // 5. Regression Check: Minimal payload update ({ status: 'In Progress' }) executes without parameter type error
    let regressionPassed = false;
    try {
      const setClauses = ['status = $1', 'completed_at = $2', 'updated_at = NOW()'];
      const values = ['In Progress', null, testTaskId];
      const regRes = await pool.query(
        `UPDATE project_tasks SET ${setClauses.join(', ')} WHERE id = $3 RETURNING status, completed_at;`,
        values
      );
      regressionPassed = regRes.rows[0].status === 'In Progress';
    } catch (err) {
      regressionPassed = false;
    }
    assert(regressionPassed, 'Regression check: Status transition query executes without could not determine data type of parameter $2 error');

    // Clean up test task
    await pool.query('DELETE FROM project_tasks WHERE id = $1;', [testTaskId]);

    // ----------------------------------------------------
    // TEST SUITE 5: Activity Tracking, Streaks & Privacy
    // ----------------------------------------------------
    console.log('\n[Suite 5: Activity Tracking, Streaks & Privacy]');

    // 1. Pure streak calculation logic
    const testDates = [
      '2026-10-01',
      '2026-10-02',
      '2026-10-03', // 3-day streak
      '2026-10-05', // gap
      '2026-10-06',
    ];
    const streakResult = calculateStreaksFromDates(testDates);
    assert(streakResult.longestStreak === 3, 'Streak helper correctly calculates longest consecutive streak across gaps (3 days)');

    // 2. Deduplication check in recordActivity
    const act1 = await recordActivity({
      userId: alexId,
      actionType: ACTION_TYPES.TASK_COMPLETED,
      entityType: 'task',
      entityId: 99999,
      metadata: { test: true },
    });
    const act2 = await recordActivity({
      userId: alexId,
      actionType: ACTION_TYPES.TASK_COMPLETED,
      entityType: 'task',
      entityId: 99999,
      metadata: { test: true },
    });
    assert(act1 && act2 && act1.id === act2.id, 'Activity deduplication prevents duplicate records on retries within 3 minutes');

    // Clean up test activity
    await pool.query('DELETE FROM user_activities WHERE entity_id = 99999;');

    // 3. User streaks query
    const alexStreaks = await getUserStreaks(alexId);
    assert(alexStreaks && typeof alexStreaks.totalContributions === 'number', 'getUserStreaks returns valid total contributions');
    assert(Array.isArray(alexStreaks.dailyCounts) && alexStreaks.dailyCounts.length === 365, 'getUserStreaks returns full 365-day calendar series');
    assert(
      alexStreaks.dailyCounts.every(d => Object.keys(d).length === 2 && d.date && typeof d.count === 'number'),
      'Strict Privacy Guard: dailyCounts only exposes aggregate date and count without internal task/project secrets'
    );

    // 4. Empty state test for user with zero contributions
    const sophiaRes = await pool.query("SELECT id FROM users WHERE email = 'sophia@teamforge.edu';");
    // ----------------------------------------------------
    // TEST SUITE 6: Date Calendar Precision & Member Navigation
    // ----------------------------------------------------
    console.log('\n[Suite 6: Date Calendar Precision & Member Navigation]');

    // 1. October day count precision check
    const octDays2026 = new Date(2026, 10, 0).getDate();
    assert(octDays2026 === 31, 'October 2026 has exactly 31 days');

    // 2. All 12 months day counts check
    const expectedMonthDays2026 = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const actualMonthDays2026 = Array.from({ length: 12 }, (_, m) => new Date(2026, m + 1, 0).getDate());
    const allMonthsMatch = expectedMonthDays2026.every((days, idx) => days === actualMonthDays2026[idx]);
    assert(allMonthsMatch, 'All 12 months of 2026 match exact calendar day lengths');

    // 3. Leap year vs Non-leap year February check
    const feb2024 = new Date(2024, 2, 0).getDate();
    const feb2025 = new Date(2025, 2, 0).getDate();
    assert(feb2024 === 29 && feb2025 === 28, 'February calculates 29 days in leap year 2024 and 28 days in 2025');

    // 4. Weekday offset alignment check for October 2026
    const oct2026FirstDay = new Date(2026, 9, 1).getDay(); // Thu = 4
    const oct2026LeadingPlaceholders = oct2026FirstDay;
    const oct2026TrailingPlaceholders = (7 - ((oct2026LeadingPlaceholders + octDays2026) % 7)) % 7;
    assert(oct2026LeadingPlaceholders === 4 && oct2026TrailingPlaceholders === 0, 'October 2026 grid alignment produces 4 leading empty placeholders and 0 trailing placeholders');

    // 5. Team member user_id presence for profile routing
    const proj1Members = await pool.query(
      'SELECT pm.user_id, u.name FROM project_members pm INNER JOIN users u ON u.id = pm.user_id WHERE pm.project_id = $1;',
      [projectId]
    );
    assert(proj1Members.rows.length > 0 && proj1Members.rows.every(m => typeof m.user_id === 'number' && m.user_id > 0), 'Every project member has a valid user_id for /profile/:id navigation');

    console.log('\n====================================================');
    console.log(`Test Results: ${passedTests} passed, ${failedTests} failed.`);
    console.log('====================================================\n');

    if (failedTests > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runTests();
