const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

async function seed() {
  console.log('[Database Seeder] Seeding development demo data...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Seed Master Skills
    console.log('Seeding skills...');
    const skillsList = [
      'JavaScript', 'React', 'Node.js', 'Express.js', 'PostgreSQL',
      'Tailwind CSS', 'Python', 'Machine Learning', 'Data Science',
      'Docker', 'Git', 'TypeScript', 'Java', 'Spring Boot',
      'Figma', 'UI/UX Design', 'C++', 'GraphQL'
    ];

    const skillMap = new Map();
    for (const skillName of skillsList) {
      const res = await client.query(
        `INSERT INTO skills (name) VALUES ($1)
         ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
         RETURNING id, name;`,
        [skillName]
      );
      skillMap.set(skillName, res.rows[0].id);
    }

    // 2. Hash default password
    const studentPasswordHash = await bcrypt.hash('Student@123', 10);
    const adminPasswordHash = await bcrypt.hash('Admin@123', 10);

    // 3. Seed Users
    console.log('Seeding users (students & admin)...');
    const usersData = [
      {
        name: 'Admin Coordinator',
        email: 'admin@teamforge.edu',
        password_hash: adminPasswordHash,
        role: 'admin',
        department: 'Computer Science',
        study_year: 'Faculty Coordinator',
        bio: 'TeamForge platform administrator and student collaboration overseer.',
        github_url: 'https://github.com/teamforge-admin',
        linkedin_url: 'https://linkedin.com/in/teamforge-admin',
      },
      {
        name: 'Alex Rivera',
        email: 'alex@teamforge.edu',
        password_hash: studentPasswordHash,
        role: 'student',
        department: 'Computer Science',
        study_year: '3rd Year (Junior)',
        bio: 'Full-stack enthusiast interested in modern web apps and distributed systems.',
        github_url: 'https://github.com/alexrivera-dev',
        linkedin_url: 'https://linkedin.com/in/alex-rivera-student',
        skills: ['JavaScript', 'React', 'Node.js', 'PostgreSQL', 'Tailwind CSS', 'Git']
      },
      {
        name: 'Priya Sharma',
        email: 'priya@teamforge.edu',
        password_hash: studentPasswordHash,
        role: 'student',
        department: 'Data Science & AI',
        study_year: '2nd Year (Sophomore)',
        bio: 'Passionate about predictive modeling, computer vision, and healthcare tech.',
        github_url: 'https://github.com/priyasharma-ds',
        linkedin_url: 'https://linkedin.com/in/priya-sharma-ai',
        skills: ['Python', 'Machine Learning', 'Data Science', 'Git']
      },
      {
        name: 'Marcus Chen',
        email: 'marcus@teamforge.edu',
        password_hash: studentPasswordHash,
        role: 'student',
        department: 'Software Engineering',
        study_year: '4th Year (Senior)',
        bio: 'Frontend architect and design system specialist. Loves clean UI and DevOps.',
        github_url: 'https://github.com/marcuschen-ui',
        linkedin_url: 'https://linkedin.com/in/marcus-chen-swe',
        skills: ['React', 'TypeScript', 'UI/UX Design', 'Figma', 'Docker', 'Tailwind CSS']
      },
      {
        name: 'Sophia Davis',
        email: 'sophia@teamforge.edu',
        password_hash: studentPasswordHash,
        role: 'student',
        department: 'Computer Engineering',
        study_year: '3rd Year (Junior)',
        bio: 'Backend developer focused on robust APIs, Spring Boot microservices, and databases.',
        github_url: 'https://github.com/sophiadavis-be',
        linkedin_url: 'https://linkedin.com/in/sophia-davis-eng',
        skills: ['Java', 'Spring Boot', 'PostgreSQL', 'Docker', 'Git']
      }
    ];

    const userMap = new Map();
    for (const u of usersData) {
      const res = await client.query(
        `INSERT INTO users (name, email, password_hash, role, department, study_year, bio, github_url, linkedin_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (email) DO UPDATE SET
           name = EXCLUDED.name,
           role = EXCLUDED.role,
           department = EXCLUDED.department,
           study_year = EXCLUDED.study_year,
           bio = EXCLUDED.bio
         RETURNING id, email;`,
        [u.name, u.email, u.password_hash, u.role, u.department, u.study_year, u.bio, u.github_url, u.linkedin_url]
      );
      const userId = res.rows[0].id;
      userMap.set(u.email, userId);

      // Assign user skills
      if (u.skills && u.skills.length > 0) {
        for (const sName of u.skills) {
          const sId = skillMap.get(sName);
          if (sId) {
            await client.query(
              `INSERT INTO user_skills (user_id, skill_id)
               VALUES ($1, $2)
               ON CONFLICT (user_id, skill_id) DO NOTHING;`,
              [userId, sId]
            );
          }
        }
      }
    }

    // 4. Seed Projects
    console.log('Seeding realistic academic projects...');
    const projectsData = [
      {
        ownerEmail: 'alex@teamforge.edu',
        title: 'Campus Food Surplus Sharing & Pantry Platform',
        description: 'A responsive full-stack platform connecting university dining halls and local student pantries to minimize daily food waste and supply fresh meals to students in need.',
        category: 'Academic',
        required_team_size: 4,
        status: 'open',
        repo_url: 'https://github.com/teamforge/campus-pantry',
        skills: ['React', 'Node.js', 'PostgreSQL', 'Tailwind CSS']
      },
      {
        ownerEmail: 'priya@teamforge.edu',
        title: 'HealthHack 2026: Cardiac Arrhythmia Detection from Wearables',
        description: 'Building an edge AI model and web dashboard to analyze real-time smartwatch ECG waveforms and notify users of potential irregularities with explainable alerts.',
        category: 'Hackathon',
        required_team_size: 3,
        status: 'open',
        repo_url: 'https://github.com/teamforge/healthhack-ecg',
        skills: ['Python', 'Machine Learning', 'Data Science']
      },
      {
        ownerEmail: 'marcus@teamforge.edu',
        title: 'CourseFlow: Intelligent Degree Audit & Schedule Optimizer',
        description: 'A student-centric tool that maps prerequisite trees, detects scheduling conflicts, and recommends optimized semester timetables with intuitive visual drag-and-drop planning.',
        category: 'Research',
        required_team_size: 4,
        status: 'open',
        repo_url: 'https://github.com/teamforge/courseflow',
        skills: ['React', 'TypeScript', 'UI/UX Design', 'Figma', 'Docker']
      }
    ];

    for (const p of projectsData) {
      const ownerId = userMap.get(p.ownerEmail);
      const res = await client.query(
        `INSERT INTO projects (owner_id, title, description, category, required_team_size, status, repo_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id;`,
        [ownerId, p.title, p.description, p.category, p.required_team_size, p.status, p.repo_url]
      );
      const projectId = res.rows[0].id;

      // Project required skills
      for (const sName of p.skills) {
        const sId = skillMap.get(sName);
        if (sId) {
          await client.query(
            `INSERT INTO project_required_skills (project_id, skill_id)
             VALUES ($1, $2)
             ON CONFLICT (project_id, skill_id) DO NOTHING;`,
            [projectId, sId]
          );
        }
      }

      // Automatically add project owner as Project Lead
      await client.query(
        `INSERT INTO project_members (project_id, user_id, member_role, joined_at)
         VALUES ($1, $2, 'Project Lead', NOW())
         ON CONFLICT (project_id, user_id) DO NOTHING;`,
        [projectId, ownerId]
      );

      // Seed initial Kanban tasks for this project
      const tasks = [
        {
          title: 'Design database schema and ER diagram',
          description: 'Define relational normalization, check constraints, and migration scripts.',
          priority: 'High',
          status: 'Completed',
          assigned_to: ownerId,
          due_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        },
        {
          title: 'Implement REST API endpoints and validation',
          description: 'Create Express routes, Zod schemas, and JWT middleware verification.',
          priority: 'High',
          status: 'In Progress',
          assigned_to: ownerId,
          due_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        },
        {
          title: 'Build responsive frontend dashboard with Tailwind',
          description: 'Construct reusable components, hover transitions, and clean card layouts.',
          priority: 'Medium',
          status: 'To Do',
          assigned_to: null,
          due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        }
      ];

      for (const task of tasks) {
        await client.query(
          `INSERT INTO project_tasks (project_id, assigned_to, created_by, title, description, priority, status, due_date, completed_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9);`,
          [
            projectId,
            task.assigned_to,
            ownerId,
            task.title,
            task.description,
            task.priority,
            task.status,
            task.due_date,
            task.status === 'Completed' ? new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) : null
          ]
        );
      }
    }

    // 5. Seed team memberships so users can collaborate & assign tasks
    console.log('Enrolling team members for realistic multi-user collaboration...');
    const alexId = userMap.get('alex@teamforge.edu');
    const priyaId = userMap.get('priya@teamforge.edu');
    const marcusId = userMap.get('marcus@teamforge.edu');

    // Get Alex's project (Pantry Platform)
    const alexProjRes = await client.query('SELECT id FROM projects WHERE owner_id = $1 LIMIT 1;', [alexId]);
    if (alexProjRes.rows.length > 0) {
      const alexProjId = alexProjRes.rows[0].id;
      // Add Priya and Marcus as active team members in Alex's project
      await client.query(
        `INSERT INTO project_members (project_id, user_id, member_role, joined_at)
         VALUES ($1, $2, 'Frontend Developer', NOW() - INTERVAL '5 days'),
                ($1, $3, 'Data Engineer', NOW() - INTERVAL '4 days')
         ON CONFLICT (project_id, user_id) DO NOTHING;`,
        [alexProjId, marcusId, priyaId]
      );
    }

    // 6. Seed realistic student activity history for streak and heatmap validation
    console.log('Seeding realistic activity history for activity streaks...');
    const activityDaysBack = [0, 1, 2, 3, 5, 6, 9, 12, 13, 14, 20, 25, 30, 45, 60, 90, 120];
    for (const daysAgo of activityDaysBack) {
      const actDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
      await client.query(
        `INSERT INTO user_activities (user_id, action_type, entity_type, entity_id, metadata, created_at)
         VALUES ($1, 'task_completed', 'task', 1, '{"title": "Initial sprint deliverables"}', $2);`,
        [alexId, actDate]
      );
      if (daysAgo <= 3) {
        // Priya has 4-day streak (0, 1, 2, 3 days ago)
        await client.query(
          `INSERT INTO user_activities (user_id, action_type, entity_type, entity_id, metadata, created_at)
           VALUES ($1, 'task_started', 'task', 2, '{"title": "Model training pipeline"}', $2);`,
          [priyaId, actDate]
        );
      }
    }

    await client.query('COMMIT');
    console.log('✓ Seeding completed successfully!');
    console.log('\nDefault Test Accounts:');
    console.log('  Admin:   admin@teamforge.edu / Admin@123');
    console.log('  Student: alex@teamforge.edu  / Student@123');
    console.log('  Student: priya@teamforge.edu / Student@123');
    console.log('  Student: marcus@teamforge.edu/ Student@123');
    console.log('  Student: sophia@teamforge.edu/ Student@123 (Zero activity - empty state test)');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('✗ Seeding failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
