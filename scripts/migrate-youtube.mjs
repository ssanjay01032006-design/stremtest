import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { ensureYouTubeSchema } from '../server/youtubeStorage.ts';
import { getDb } from '../server/neonDb.ts';

async function run() {
  console.log('--- Migrating Isolated StreamTest Neon DB for YouTube Direct Upload ---');
  await ensureYouTubeSchema();
  const sql = getDb();
  const cols = await sql`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'lessons'
      AND column_name IN (
        'video_provider',
        'youtube_video_id',
        'youtube_privacy_status',
        'youtube_processing_status',
        'video_status',
        'uploaded_at',
        'updated_at'
      )
    ORDER BY column_name;
  `;
  console.log('Verified lessons columns:', cols.map((c) => c.column_name).join(', '));
  console.log('YouTube DB migration completed successfully!');
}

run().catch((err) => {
  console.error('YouTube DB migration failed:', err);
  process.exit(1);
});
