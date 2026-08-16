import { Pool } from 'pg';

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// An idle client throwing (e.g. the DB connection dropping) must not crash
// the process — the app keeps serving live traffic off in-memory state even
// if persistence is briefly unavailable.
pool.on('error', (err) => {
  console.error('Unexpected error on idle Postgres client', err);
});

export async function initializeDb(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS rooms (
      code VARCHAR(255) PRIMARY KEY,
      video_id VARCHAR(255) DEFAULT NULL,
      current_time_seconds NUMERIC DEFAULT 0,
      play_state VARCHAR(50) DEFAULT 'PAUSED',
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS participant_sessions (
      id SERIAL PRIMARY KEY,
      room_code VARCHAR(255) REFERENCES rooms(code) ON DELETE CASCADE,
      user_id VARCHAR(255) NOT NULL,
      username VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL,
      joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      left_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
    );
  `);
  console.log('✅ Database tables created/verified successfully.');
}