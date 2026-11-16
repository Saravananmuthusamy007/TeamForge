const { pool } = require('../config/db');

async function checkConnection() {
  console.log('\n--- Checking PostgreSQL Connection ---');
  console.log(`Target Host: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}`);
  console.log(`Database:    ${process.env.DB_NAME || 'teamforge_db'}`);
  console.log(`User:        ${process.env.DB_USER || 'postgres'}`);
  console.log(`Password:    ${process.env.DB_PASSWORD ? '******** (Provided)' : 'NOT SET'}\n`);

  if (!process.env.DB_PASSWORD) {
    console.error('❌ Error: DB_PASSWORD is not set in server/.env.');
    console.error('Please create server/.env and add: DB_PASSWORD=your_actual_password');
    process.exit(1);
  }

  try {
    const res = await pool.query('SELECT version(), NOW() as current_time;');
    console.log('✅ SUCCESS: Connected to PostgreSQL successfully!');
    console.log(`Version: ${res.rows[0].version.split(',')[0]}`);
    console.log(`Server Time: ${res.rows[0].current_time}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Connection Failed:');
    if (err.code === '28P01') {
      console.error('Password authentication failed. Please check your password in server/.env');
    } else if (err.code === '3D000') {
      console.error(`Database "${process.env.DB_NAME || 'teamforge_db'}" does not exist yet.`);
      console.error('Create it in pgAdmin 4 or run:');
      console.error('  createdb -U postgres teamforge_db');
    } else if (err.code === 'ECONNREFUSED') {
      console.error('Connection refused. Ensure the PostgreSQL Windows Service is running.');
    } else {
      console.error(err.message);
    }
    process.exit(1);
  } finally {
    await pool.end();
  }
}

checkConnection();
