import type { IncomingMessage, ServerResponse } from 'http';
import crypto from 'crypto';
import { getDb } from './neonDb.ts';
import type { AuthenticatedSession } from './neonApi.ts';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const YOUTUBE_UPLOAD_API = 'https://www.googleapis.com/upload/youtube/v3/videos';

// Scopes for YouTube direct upload, processing status check, and channel/account identification
const YOUTUBE_SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/userinfo.email'
].join(' ');

async function parseJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(Buffer.from(c)));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON request body'));
      }
    });
    req.on('error', reject);
  });
}

function parseCookies(req: IncomingMessage): Record<string, string> {
  const header = req.headers.cookie || '';
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      result[k] = decodeURIComponent(v);
    }
  }
  return result;
}

export function getYouTubeOAuthRedirectUri(req: IncomingMessage): string {
  const envUri = (process.env.YOUTUBE_REDIRECT_URI || '').trim();
  if (envUri) {
    return envUri;
  }
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || '';
  if (host.includes('localhost') || host.includes('127.0.0.1')) {
    return 'http://localhost:5173/api/admin/storage/youtube/callback';
  }
  if (host) {
    const proto = (req.headers['x-forwarded-proto'] as string) || 'https';
    return `${proto}://${host}/api/admin/storage/youtube/callback`;
  }
  const appBase = process.env.APP_BASE_URL || 'http://localhost:5173';
  return `${appBase.replace(/\/$/, '')}/api/admin/storage/youtube/callback`;
}

/**
 * Ensures youtube_storage table and YouTube columns on lessons exist.
 * Safe and idempotent.
 */
export async function ensureYouTubeSchema(): Promise<void> {
  const sql = getDb();
  await sql`
    CREATE TABLE IF NOT EXISTS youtube_storage (
      id TEXT PRIMARY KEY,
      connected_email TEXT,
      channel_id TEXT,
      channel_title TEXT,
      refresh_token TEXT,
      access_token TEXT,
      token_expiry TIMESTAMPTZ,
      is_connected BOOLEAN DEFAULT FALSE,
      last_verified_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;
  await sql`ALTER TABLE lessons ADD COLUMN IF NOT EXISTS video_provider TEXT DEFAULT 'google_drive';`;
  await sql`ALTER TABLE lessons ADD COLUMN IF NOT EXISTS youtube_video_id TEXT;`;
  await sql`ALTER TABLE lessons ADD COLUMN IF NOT EXISTS youtube_privacy_status TEXT;`;
  await sql`ALTER TABLE lessons ADD COLUMN IF NOT EXISTS youtube_processing_status TEXT;`;
  await sql`ALTER TABLE lessons ADD COLUMN IF NOT EXISTS video_status TEXT;`;
  await sql`ALTER TABLE lessons ADD COLUMN IF NOT EXISTS uploaded_at TIMESTAMPTZ;`;
  await sql`ALTER TABLE lessons ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();`;
}

/**
 * Validates or refreshes the YouTube OAuth access token using the stored refresh_token.
 * Never exposes refresh_token or client_secret to the browser.
 */
export async function getValidYouTubeAccessToken(): Promise<{
  accessToken: string;
  channelId: string;
  channelTitle: string;
}> {
  await ensureYouTubeSchema();
  const sql = getDb();
  const rows = await sql`
    SELECT id, refresh_token, access_token, token_expiry, channel_id, channel_title, is_connected
    FROM youtube_storage
    WHERE id = 'default';
  `;

  if (rows.length === 0 || !rows[0].refresh_token || !rows[0].is_connected) {
    throw new Error('YouTube account is not connected. Please authorize YouTube in Admin Settings.');
  }

  const record = rows[0];
  const now = new Date();
  const expiry = record.token_expiry ? new Date(record.token_expiry) : new Date(0);

  if (record.access_token && expiry.getTime() - now.getTime() > 5 * 60 * 1000) {
    return {
      accessToken: record.access_token,
      channelId: record.channel_id || '',
      channelTitle: record.channel_title || ''
    };
  }

  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('YouTube OAuth client credentials (YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET) are not configured on the server.');
  }

  const params = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: record.refresh_token,
    grant_type: 'refresh_token'
  });

  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString()
  });

  if (!res.ok) {
    const errText = await res.text();
    await sql`
      UPDATE youtube_storage
      SET is_connected = FALSE, updated_at = NOW()
      WHERE id = 'default';
    `;
    throw new Error(`Failed to refresh YouTube access token: ${errText}. Please reauthorize in Admin Settings.`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  const newExpiry = new Date(Date.now() + (data.expires_in || 3600) * 1000);

  await sql`
    UPDATE youtube_storage
    SET access_token = ${data.access_token},
        token_expiry = ${newExpiry.toISOString()},
        last_verified_at = NOW(),
        updated_at = NOW()
    WHERE id = 'default';
  `;

  return {
    accessToken: data.access_token,
    channelId: record.channel_id || '',
    channelTitle: record.channel_title || ''
  };
}

/**
 * GET /api/admin/storage/youtube/auth
 * Starts OAuth 2.0 Authorization Code flow for the dedicated YouTube account.
 */
export async function handleYouTubeAuth(
  req: IncomingMessage,
  res: ServerResponse,
  adminUser: AuthenticatedSession
): Promise<void> {
  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'YouTube OAuth credentials (YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET) are not configured.'
      })
    );
    return;
  }

  const redirectUri = getYouTubeOAuthRedirectUri(req);
  const nonce = crypto.randomBytes(24).toString('hex');
  const payload = JSON.stringify({ nonce, adminId: adminUser.userId, timestamp: Date.now() });
  const b64 = Buffer.from(payload).toString('base64url');
  const sig = crypto.createHmac('sha256', clientSecret).update(b64).digest('base64url');
  const state = `${b64}.${sig}`;

  const authUrl = new URL(GOOGLE_AUTH_URL);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', YOUTUBE_SCOPES);
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent');
  authUrl.searchParams.set('state', state);

  const isProduction =
    process.env.NODE_ENV === 'production' ||
    (req.headers.host && !req.headers.host.includes('localhost') && !req.headers.host.includes('127.0.0.1'));
  const secureFlag = isProduction ? '; Secure' : '';

  res.statusCode = 302;
  res.setHeader('Location', authUrl.toString());
  res.setHeader(
    'Set-Cookie',
    `strem_youtube_state=${nonce}; HttpOnly; Path=/; SameSite=Lax; Max-Age=600${secureFlag}`
  );
  res.end();
}

/**
 * GET /api/admin/storage/youtube/callback
 * Validates state, exchanges authorization code for tokens, fetches channel info, and stores tokens in Neon.
 */
export async function handleYouTubeCallback(
  rawUrl: string,
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    res.statusCode = 302;
    res.setHeader('Location', '/admin/settings?youtube_error=youtube_config_missing');
    res.end();
    return;
  }

  const parsedUrl = new URL(rawUrl, 'http://localhost');
  const code = parsedUrl.searchParams.get('code');
  const state = parsedUrl.searchParams.get('state');
  const error = parsedUrl.searchParams.get('error');

  if (error || !code || !state) {
    res.statusCode = 302;
    res.setHeader(
      'Location',
      `/admin/settings?youtube_error=youtube_auth_cancelled&message=${encodeURIComponent(error || 'Authorization was cancelled')}`
    );
    res.end();
    return;
  }

  const parts = state.split('.');
  if (parts.length !== 2) {
    res.statusCode = 302;
    res.setHeader('Location', '/admin/settings?youtube_error=invalid_youtube_state');
    res.end();
    return;
  }

  const [b64Payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', clientSecret).update(b64Payload).digest('base64url');
  if (sig !== expectedSig) {
    res.statusCode = 302;
    res.setHeader('Location', '/admin/settings?youtube_error=youtube_state_tampered');
    res.end();
    return;
  }

  // Validate nonce cookie against state payload
  try {
    const decoded = JSON.parse(Buffer.from(b64Payload, 'base64url').toString('utf8'));
    const cookies = parseCookies(req);
    if (cookies['strem_youtube_state'] && cookies['strem_youtube_state'] !== decoded.nonce) {
      res.statusCode = 302;
      res.setHeader('Location', '/admin/settings?youtube_error=youtube_nonce_mismatch');
      res.end();
      return;
    }
  } catch {
    res.statusCode = 302;
    res.setHeader('Location', '/admin/settings?youtube_error=invalid_youtube_state');
    res.end();
    return;
  }

  const redirectUri = getYouTubeOAuthRedirectUri(req);

  try {
    await ensureYouTubeSchema();

    const body = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code'
    });

    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      throw new Error(`Token exchange failed: ${errText}`);
    }

    const tokenData = (await tokenRes.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
    };

    if (!tokenData.access_token) {
      throw new Error('No access token received from Google.');
    }

    let connectedEmail = '';
    try {
      const userinfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });
      if (userinfoRes.ok) {
        const u = (await userinfoRes.json()) as { email?: string };
        if (u.email) connectedEmail = u.email;
      }
    } catch {
      // Non-critical
    }

    let channelId = '';
    let channelTitle = '';
    try {
      const chRes = await fetch(`${YOUTUBE_API_BASE}/channels?part=snippet&mine=true`, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });
      if (chRes.ok) {
        const chData = (await chRes.json()) as {
          items?: Array<{ id?: string; snippet?: { title?: string } }>;
        };
        if (chData.items && chData.items.length > 0) {
          channelId = chData.items[0].id || '';
          channelTitle = chData.items[0].snippet?.title || '';
        }
      }
    } catch {
      // Non-critical
    }

    const expiry = new Date(Date.now() + (tokenData.expires_in || 3600) * 1000);
    const sql = getDb();

    if (tokenData.refresh_token) {
      await sql`
        INSERT INTO youtube_storage (
          id, connected_email, channel_id, channel_title,
          refresh_token, access_token, token_expiry,
          is_connected, last_verified_at, updated_at
        )
        VALUES (
          'default', ${connectedEmail}, ${channelId}, ${channelTitle},
          ${tokenData.refresh_token}, ${tokenData.access_token}, ${expiry.toISOString()},
          TRUE, NOW(), NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          connected_email = EXCLUDED.connected_email,
          channel_id = EXCLUDED.channel_id,
          channel_title = EXCLUDED.channel_title,
          refresh_token = EXCLUDED.refresh_token,
          access_token = EXCLUDED.access_token,
          token_expiry = EXCLUDED.token_expiry,
          is_connected = TRUE,
          last_verified_at = NOW(),
          updated_at = NOW();
      `;
    } else {
      await sql`
        UPDATE youtube_storage
        SET connected_email = ${connectedEmail},
            channel_id = ${channelId},
            channel_title = ${channelTitle},
            access_token = ${tokenData.access_token},
            token_expiry = ${expiry.toISOString()},
            is_connected = TRUE,
            last_verified_at = NOW(),
            updated_at = NOW()
        WHERE id = 'default';
      `;
    }

    res.statusCode = 302;
    res.setHeader('Set-Cookie', 'strem_youtube_state=; HttpOnly; Path=/; Max-Age=0');
    res.setHeader('Location', '/admin/settings?youtube=connected');
    res.end();
  } catch (err: any) {
    console.error('YouTube OAuth callback error:', err);
    res.statusCode = 302;
    res.setHeader(
      'Location',
      `/admin/settings?youtube_error=youtube_callback_failed&message=${encodeURIComponent(err?.message || 'OAuth callback failed')}`
    );
    res.end();
  }
}

/**
 * GET /api/admin/storage/youtube/status
 * Returns sanitized YouTube connection status (never exposes tokens or secrets).
 */
export async function handleYouTubeStatus(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    await ensureYouTubeSchema();
    const sql = getDb();
    const rows = await sql`
      SELECT connected_email, channel_id, channel_title, is_connected, last_verified_at, refresh_token
      FROM youtube_storage
      WHERE id = 'default';
    `;

    if (rows.length === 0 || !rows[0].is_connected || !rows[0].refresh_token) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ connected: false }));
      return;
    }

    const r = rows[0];
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        connected: true,
        email: r.connected_email || '',
        channelId: r.channel_id || '',
        channelTitle: r.channel_title || '',
        lastVerifiedAt: r.last_verified_at
      })
    );
  } catch (err: any) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ connected: false, error: err?.message || 'Failed to read YouTube status' }));
  }
}

/**
 * POST /api/admin/storage/youtube/disconnect
 * Safely disconnects the YouTube account and clears stored OAuth tokens.
 */
export async function handleYouTubeDisconnect(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    await ensureYouTubeSchema();
    const sql = getDb();
    await sql`
      UPDATE youtube_storage
      SET refresh_token = NULL,
          access_token = NULL,
          token_expiry = NULL,
          is_connected = FALSE,
          updated_at = NOW()
      WHERE id = 'default';
    `;
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: true }));
  } catch (err: any) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err?.message || 'Failed to disconnect YouTube account' }));
  }
}

/**
 * POST /api/admin/storage/youtube/create-upload-session
 * Initiates a YouTube Data API v3 resumable upload session and returns ONLY the resumable upload URL.
 * Video bytes NEVER pass through the StreamTest backend.
 */
export async function handleYouTubeCreateUploadSession(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  try {
    const body = await parseJsonBody(req);
    const {
      lessonId,
      courseId,
      lessonTitle: bodyLessonTitle,
      courseTitle: bodyCourseTitle,
      filename,
      fileSize,
      mimeType
    } = body || {};

    if (!filename || !fileSize || Number(fileSize) <= 0) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Valid filename and fileSize are required.' }));
      return;
    }

    const contentType = typeof mimeType === 'string' && mimeType.startsWith('video/') ? mimeType : 'video/mp4';

    await ensureYouTubeSchema();
    const sql = getDb();

    // Validate course and lesson if present in DB; fallback to editor-provided titles for unsaved draft lessons
    let resolvedCourseTitle = String(bodyCourseTitle || 'StreamTest Course').trim();
    let resolvedLessonTitle = String(bodyLessonTitle || filename).trim();
    let resolvedDescription = `Lesson video for ${resolvedCourseTitle} — ${resolvedLessonTitle}`;

    if (courseId) {
      const courseRows = await sql`SELECT id, title FROM courses WHERE id = ${String(courseId)} LIMIT 1;`;
      if (courseRows.length > 0 && courseRows[0].title) {
        resolvedCourseTitle = courseRows[0].title;
      }
    }

    if (lessonId) {
      const lessonRows = await sql`SELECT id, title, description FROM lessons WHERE id = ${String(lessonId)} LIMIT 1;`;
      if (lessonRows.length > 0) {
        resolvedLessonTitle = lessonRows[0].title || resolvedLessonTitle;
        if (lessonRows[0].description) {
          resolvedDescription = `${resolvedCourseTitle} — ${resolvedLessonTitle}\n\n${lessonRows[0].description}`;
        }
      }
    }

    const { accessToken } = await getValidYouTubeAccessToken();

    // Forward the browser's Origin so Google's resumable upload URL includes CORS headers for direct browser PUTs
    const browserOrigin =
      (req.headers.origin as string) ||
      process.env.APP_BASE_URL ||
      'http://localhost:5173';

    const videoTitle = `${resolvedCourseTitle} — ${resolvedLessonTitle}`.slice(0, 100);
    const metadata = {
      snippet: {
        title: videoTitle,
        description: resolvedDescription.slice(0, 5000),
        categoryId: '27' // Education
      },
      status: {
        privacyStatus: 'unlisted',
        selfDeclaredMadeForKids: false
      }
    };

    const initRes = await fetch(`${YOUTUBE_UPLOAD_API}?uploadType=resumable&part=snippet,status`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(Number(fileSize)),
        'X-Upload-Content-Type': contentType,
        Origin: browserOrigin
      },
      body: JSON.stringify(metadata)
    });

    if (!initRes.ok) {
      const errText = await initRes.text();
      throw new Error(`YouTube resumable upload initiation failed (${initRes.status}): ${errText}`);
    }

    const uploadUrl = initRes.headers.get('location');
    if (!uploadUrl) {
      throw new Error('YouTube did not return a resumable upload Location header.');
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        uploadUrl,
        videoTitle,
        privacyStatus: 'unlisted'
      })
    );
  } catch (err: any) {
    console.error('YouTube create-upload-session error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err?.message || 'Failed to initiate YouTube upload session' }));
  }
}

/**
 * Queries YouTube Data API v3 for a video's privacy and processing status.
 * Lightweight metadata-only request; never fetches video bytes.
 */
async function fetchYouTubeVideoMetadata(videoId: string): Promise<{
  videoId: string;
  privacyStatus: string;
  processingStatus: string;
  uploadStatus: string;
  failureReason?: string;
  partsProcessed?: number;
  partsTotal?: number;
}> {
  const { accessToken } = await getValidYouTubeAccessToken();
  const res = await fetch(
    `${YOUTUBE_API_BASE}/videos?part=status,processingDetails&id=${encodeURIComponent(videoId)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` }
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to fetch YouTube video status (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    items?: Array<{
      id: string;
      status?: { privacyStatus?: string; uploadStatus?: string; failureReason?: string };
      processingDetails?: {
        processingStatus?: string;
        processingProgress?: { partsProcessed?: number; partsTotal?: number };
      };
    }>;
  };

  if (!data.items || data.items.length === 0) {
    throw new Error(`YouTube video ${videoId} was not found.`);
  }

  const item = data.items[0];
  return {
    videoId: item.id,
    privacyStatus: item.status?.privacyStatus || 'unknown',
    uploadStatus: item.status?.uploadStatus || 'unknown',
    failureReason: item.status?.failureReason,
    processingStatus: item.processingDetails?.processingStatus || 'processing',
    partsProcessed: item.processingDetails?.processingProgress?.partsProcessed,
    partsTotal: item.processingDetails?.processingProgress?.partsTotal
  };
}

/**
 * POST /api/admin/storage/youtube/complete-upload
 * Validates the uploaded YouTube video resource, confirms unlisted privacy, and records metadata on the lesson.
 */
export async function handleYouTubeCompleteUpload(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  try {
    const body = await parseJsonBody(req);
    const { lessonId, youtubeVideoId, duration, deferLessonUpdate } = body || {};

    if (!youtubeVideoId || typeof youtubeVideoId !== 'string') {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'youtubeVideoId is required.' }));
      return;
    }

    const meta = await fetchYouTubeVideoMetadata(youtubeVideoId.trim());
    const videoStatus =
      meta.processingStatus === 'succeeded'
        ? 'ready'
        : meta.processingStatus === 'failed' || meta.processingStatus === 'terminated'
        ? 'failed'
        : 'processing';

    const embedUrl = `https://www.youtube.com/embed/${meta.videoId}`;

    if (lessonId && !deferLessonUpdate) {
      await ensureYouTubeSchema();
      const sql = getDb();
      const existing = await sql`SELECT id FROM lessons WHERE id = ${String(lessonId)} LIMIT 1;`;
      if (existing.length > 0) {
        await sql`
          UPDATE lessons
          SET video_provider = 'youtube',
              youtube_video_id = ${meta.videoId},
              youtube_privacy_status = ${meta.privacyStatus},
              youtube_processing_status = ${meta.processingStatus},
              video_status = ${videoStatus},
              video_reference = ${embedUrl},
              duration = COALESCE(NULLIF(${String(duration || '')}, ''), duration),
              uploaded_at = NOW(),
              updated_at = NOW()
          WHERE id = ${String(lessonId)};
        `;
      }
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: true,
        videoId: meta.videoId,
        embedUrl,
        privacyStatus: meta.privacyStatus,
        processingStatus: meta.processingStatus,
        videoStatus
      })
    );
  } catch (err: any) {
    console.error('YouTube complete-upload error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err?.message || 'Failed to validate YouTube upload' }));
  }
}

/**
 * GET /api/admin/storage/youtube/video-status?videoId=...&lessonId=...
 * Lightweight polling endpoint to check YouTube video processing status.
 */
export async function handleYouTubeVideoStatus(
  rawUrl: string,
  _req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  try {
    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const videoId = parsedUrl.searchParams.get('videoId');
    const lessonId = parsedUrl.searchParams.get('lessonId');

    if (!videoId) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'videoId query parameter is required.' }));
      return;
    }

    const meta = await fetchYouTubeVideoMetadata(videoId.trim());
    const videoStatus =
      meta.processingStatus === 'succeeded'
        ? 'ready'
        : meta.processingStatus === 'failed' || meta.processingStatus === 'terminated'
        ? 'failed'
        : 'processing';

    if (lessonId) {
      await ensureYouTubeSchema();
      const sql = getDb();
      await sql`
        UPDATE lessons
        SET youtube_privacy_status = ${meta.privacyStatus},
            youtube_processing_status = ${meta.processingStatus},
            video_status = ${videoStatus},
            updated_at = NOW()
        WHERE id = ${String(lessonId)} AND youtube_video_id = ${meta.videoId};
      `;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        videoId: meta.videoId,
        privacyStatus: meta.privacyStatus,
        processingStatus: meta.processingStatus,
        uploadStatus: meta.uploadStatus,
        failureReason: meta.failureReason,
        videoStatus,
        partsProcessed: meta.partsProcessed,
        partsTotal: meta.partsTotal
      })
    );
  } catch (err: any) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err?.message || 'Failed to check YouTube video processing status' }));
  }
}
