import type { IncomingMessage, ServerResponse } from 'http';
import crypto from 'crypto';
import https from 'https';
import {
  S3Client,
  PutObjectCommand,
  ListObjectsV2Command
} from '@aws-sdk/client-s3';
import { NodeHttpHandler } from '@smithy/node-http-handler';
import { getDb, hashPassword, verifyPassword } from './neonDb.ts';
import {
  dispatchEmailAsync,
  sendTransactionalEmail,
  generateWelcomeEmail,
  generatePasswordResetOtpEmail,
  generateOrderCreatedEmail,
  generateCourseActivatedEmail,
  generateCourseCancelledEmail,
  generateCourseCompletedEmail
} from './emailService.ts';
import { handleCommerceRoute } from './ecommerceApi.ts';
import { handleGoogleAuth, handleGoogleCallback } from './googleAuth.ts';
import {
  handleDriveAuth,
  handleDriveCallback,
  handleDriveStatus,
  handleDriveDisconnect,
  handleInitiateUpload,
  handleUploadChunk,
  handleCompleteDirectUpload,
  handleDeleteVideo,
  handleVideoStream,
  deleteDriveFileById
} from './googleDriveStorage.ts';
import {
  ensureYouTubeSchema,
  handleYouTubeAuth,
  handleYouTubeCallback,
  handleYouTubeStatus,
  handleYouTubeDisconnect,
  handleYouTubeCreateUploadSession,
  handleYouTubeCompleteUpload,
  handleYouTubeVideoStatus
} from './youtubeStorage.ts';

const S3_HOST_IPS: Record<string, string> = {
  'br-nameless-shadow-be385s8t.storage.c-9.us-east-2.aws.neon.tech': '3.139.184.240',
  'storage.c-9.us-east-2.aws.neon.tech': '3.139.184.240'
};

function getS3() {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_REGION || 'us-east-2';

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error('Neon Object Storage credentials not fully configured');
  }

  const agent = new https.Agent({
    lookup: (hostname: string, options: any, callback: any) => {
      const cb = typeof options === 'function' ? options : callback;
      const opts = typeof options === 'object' ? options : {};
      const ip = S3_HOST_IPS[hostname] || '18.119.63.132';
      if (opts && opts.all) {
        return cb(null, [{ address: ip, family: 4 }]);
      }
      return cb(null, ip, 4);
    }
  });

  return new S3Client({
    endpoint,
    region,
    forcePathStyle: true,
    requestHandler: new NodeHttpHandler({
      httpsAgent: agent
    }),
    credentials: {
      accessKeyId,
      secretAccessKey
    }
  });
}

const loginRateLimitMap = new Map<string, { attempts: number; lockedUntil: number }>();

function parseCookies(req: IncomingMessage): Record<string, string> {
  const list: Record<string, string> = {};
  const rc = req.headers.cookie;
  if (!rc) return list;

  rc.split(';').forEach(cookie => {
    const parts = cookie.split('=');
    const key = parts.shift()?.trim();
    if (key) {
      list[key] = decodeURI(parts.join('='));
    }
  });
  return list;
}

function extractSessionToken(req: IncomingMessage): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }
  const cookies = parseCookies(req);
  if (cookies['strem_session']) {
    return cookies['strem_session'].trim();
  }
  try {
    const url = new URL(req.url || '', 'http://localhost');
    const queryToken = url.searchParams.get('token');
    if (queryToken && queryToken.trim().length > 0) {
      return queryToken.trim();
    }
  } catch { }
  return null;
}

export interface AuthenticatedSession {
  userId: string;
  role: 'USER' | 'ADMIN';
  email: string;
  name: string;
}

const sessionCache = new Map<string, { session: AuthenticatedSession; expiresAt: number }>();

async function getAuthenticatedUser(req: IncomingMessage): Promise<AuthenticatedSession | null> {
  const token = extractSessionToken(req);
  if (!token) return null;

  const cached = sessionCache.get(token);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.session;
  }

  try {
    const sql = getDb();
    const rows = await sql`
      SELECT s.id as session_id, s.user_id, s.role as session_role, u.name, u.email, u.role as user_role
      FROM sessions s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ${token} AND s.expires_at > NOW();
    `;

    if (rows.length === 0) return null;

    const row = rows[0];
    const session: AuthenticatedSession = {
      userId: row.user_id,
      role: row.user_role as 'USER' | 'ADMIN',
      email: row.email,
      name: row.name
    };
    sessionCache.set(token, { session, expiresAt: Date.now() + 45_000 });
    return session;
  } catch (err) {
    console.error('Session authentication error:', err);
    return null;
  }
}

function readJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

export async function handleNeonApi(req: IncomingMessage, res: ServerResponse, next?: () => void) {
  const rawUrl = req.url || '';
  const parsedUrl = new URL(rawUrl, 'http://localhost');

  // Extract path from ?path= query (set by Vercel rewrite /api/(.*) -> /api?path=$1), or matched path header, or parsed pathname
  const queryPath = parsedUrl.searchParams.get('path');
  const matchedPath = (req.headers['x-matched-path'] as string) || (req.headers['x-invoke-path'] as string);

  let pathname = parsedUrl.pathname;
  if (queryPath) {
    pathname = queryPath.startsWith('/') ? `/api${queryPath}` : `/api/${queryPath}`;
  } else if (matchedPath && matchedPath.startsWith('/api/') && matchedPath !== '/api') {
    pathname = matchedPath;
  }

  // If hit at root /api or /api/, return health check
  if (pathname === '/api' || pathname === '/api/') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ status: 'ok', name: 'Strem API Engine', time: new Date().toISOString() }));
    return;
  }

  // Intercept all /api/* routes
  if (!pathname.startsWith('/api/')) {
    if (next) return next();
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Endpoint not found' }));
    return;
  }

  res.setHeader('Content-Type', 'application/json');

  try {
    // -------------------------------------------------------------
    // 1. NEON INFRASTRUCTURE ENDPOINTS
    // -------------------------------------------------------------
    if (pathname === '/api/neon/status' && req.method === 'GET') {
      await handleStatus(res);
      return;
    }
    if (pathname === '/api/neon/query' && req.method === 'POST') {
      const session = await getAuthenticatedUser(req);
      if (!session) {
        res.statusCode = 401;
        res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
        return;
      }
      if (session.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
        return;
      }
      await handleQuery(req, res);
      return;
    }
    if (pathname.startsWith('/api/neon/storage/list') && req.method === 'GET') {
      const session = await getAuthenticatedUser(req);
      if (!session) {
        res.statusCode = 401;
        res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
        return;
      }
      if (session.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
        return;
      }
      await handleListStorage(rawUrl, res);
      return;
    }
    if (pathname === '/api/neon/storage/upload' && req.method === 'POST') {
      const session = await getAuthenticatedUser(req);
      if (!session) {
        res.statusCode = 401;
        res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
        return;
      }
      if (session.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
        return;
      }
      await handleUpload(req, res);
      return;
    }

    // -------------------------------------------------------------
    // 1B. PHYSICAL PRODUCT E-COMMERCE, CART, WISHLIST, COD & CRM
    // -------------------------------------------------------------
    const handledCommerce = await handleCommerceRoute(pathname, parsedUrl, req, res, {
      getAuthenticatedUser,
      readJsonBody,
      getS3
    });
    if (handledCommerce) {
      return;
    }

    // -------------------------------------------------------------
    // 2. UNIFIED AUTHENTICATION ENDPOINTS
    // -------------------------------------------------------------
    if (pathname === '/api/auth/google' && req.method === 'GET') {
      await handleGoogleAuth(rawUrl, req, res);
      return;
    }
    if (pathname === '/api/auth/callback/google' && req.method === 'GET') {
      await handleGoogleCallback(rawUrl, req, res);
      return;
    }
    if (pathname === '/api/auth/signup' && req.method === 'POST') {
      await handleSignUp(req, res);
      return;
    }
    if (pathname === '/api/auth/signin' && req.method === 'POST') {
      await handleSignIn(req, res);
      return;
    }
    if (pathname === '/api/auth/me' && req.method === 'GET') {
      await handleAuthMe(req, res);
      return;
    }
    if (pathname === '/api/auth/signout' && req.method === 'POST') {
      await handleSignOut(req, res);
      return;
    }
    if (pathname === '/api/auth/forgot-password/send-otp' && req.method === 'POST') {
      await handleForgotPasswordSendOtp(req, res);
      return;
    }
    if (pathname === '/api/auth/forgot-password/verify-otp' && req.method === 'POST') {
      await handleForgotPasswordVerifyOtp(req, res);
      return;
    }
    if (pathname === '/api/auth/forgot-password/reset-password' && req.method === 'POST') {
      await handleForgotPasswordResetPassword(req, res);
      return;
    }

    // -------------------------------------------------------------
    // 3. USER PROFILE & SETTINGS ENDPOINTS
    // -------------------------------------------------------------
    if (pathname === '/api/user/profile' && req.method === 'GET') {
      await handleUserProfile(req, res);
      return;
    }
    if (pathname === '/api/user/profile' && req.method === 'PUT') {
      await handleUpdateUserProfile(req, res);
      return;
    }
    if (pathname === '/api/user/change-password' && req.method === 'POST') {
      await handleChangePassword(req, res);
      return;
    }

    // -------------------------------------------------------------
    // 4. USER ORDERS & LEARNING (DATA ISOLATION)
    // -------------------------------------------------------------
    if (pathname === '/api/user/orders' && req.method === 'GET') {
      await handleUserOrders(req, res);
      return;
    }
    if (pathname === '/api/user/courses' && req.method === 'GET') {
      await handleUserCourses(req, res);
      return;
    }
    if (pathname === '/api/user/progress' && req.method === 'POST') {
      await handleUserProgress(req, res);
      return;
    }

    // -------------------------------------------------------------
    // 5. PUBLIC COURSE CATALOG & CATEGORIES (READ-ONLY)
    // -------------------------------------------------------------
    if (pathname === '/api/categories' && req.method === 'GET') {
      await handleListCategories(res);
      return;
    }
    if (pathname === '/api/courses' && req.method === 'GET') {
      await handleListCourses(res);
      return;
    }
    if (pathname.startsWith('/api/courses/') && !pathname.endsWith('/classroom') && req.method === 'GET') {
      const idOrSlug = pathname.replace('/api/courses/', '');
      if (!parsedUrl.searchParams.has('t')) {
        res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=600');
        res.setHeader('CDN-Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
        res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
      }
      await handleGetCourseDetail(idOrSlug, res);
      return;
    }
    if (pathname.endsWith('/classroom') && req.method === 'GET') {
      const courseId = pathname.replace('/api/courses/', '').replace('/classroom', '');
      await handleCourseClassroom(courseId, req, res);
      return;
    }

    // -------------------------------------------------------------
    // 6. WHATSAPP & RAZORPAY E-COMMERCE ORDER CREATION
    // -------------------------------------------------------------
    if (pathname === '/api/orders/create' && req.method === 'POST') {
      await handleCreateWhatsAppOrder(req, res);
      return;
    }
    if (pathname === '/api/orders/razorpay/create-order' && req.method === 'POST') {
      await handleCreateRazorpayOrder(req, res);
      return;
    }
    if (pathname === '/api/orders/razorpay/process' && req.method === 'POST') {
      await handleProcessRazorpayCoursePayment(req, res);
      return;
    }

    // -------------------------------------------------------------
    // 7. ADMIN MANAGEMENT ENDPOINTS (ROLE-VERIFIED)
    // -------------------------------------------------------------
    if (pathname === '/api/admin/orders' && req.method === 'GET') {
      await handleAdminOrders(parsedUrl, req, res);
      return;
    }
    if (pathname === '/api/admin/payments' && req.method === 'GET') {
      await handleAdminPayments(req, res);
      return;
    }
    if (pathname === '/api/admin/set-test-pricing' && req.method === 'POST') {
      await handleAdminSetOneRupeePricing(req, res);
      return;
    }
    if (pathname.startsWith('/api/admin/orders/') && pathname.endsWith('/confirm-payment') && req.method === 'POST') {
      const orderId = pathname.replace('/api/admin/orders/', '').replace('/confirm-payment', '');
      await handleAdminConfirmPayment(orderId, req, res);
      return;
    }
    if (pathname.startsWith('/api/admin/orders/') && pathname.endsWith('/cancel') && req.method === 'POST') {
      const orderId = pathname.replace('/api/admin/orders/', '').replace('/cancel', '');
      await handleAdminCancelOrder(orderId, req, res);
      return;
    }
    if (pathname.startsWith('/api/admin/orders/') && pathname.endsWith('/refund') && req.method === 'POST') {
      const orderId = pathname.replace('/api/admin/orders/', '').replace('/refund', '');
      await handleAdminRefundOrder(orderId, req, res);
      return;
    }
    if (pathname.startsWith('/api/admin/orders/') && req.method === 'DELETE') {
      const orderId = decodeURIComponent(pathname.replace('/api/admin/orders/', ''));
      await handleAdminDeleteOrder(orderId, req, res);
      return;
    }
    if (pathname === '/api/admin/users' && req.method === 'GET') {
      await handleAdminUsers(req, res);
      return;
    }
    if (pathname.startsWith('/api/admin/users/') && pathname.endsWith('/status') && req.method === 'POST') {
      const targetUserId = pathname.replace('/api/admin/users/', '').replace('/status', '');
      await handleAdminToggleUserStatus(targetUserId, req, res);
      return;
    }
    if (pathname.startsWith('/api/admin/users/') && req.method === 'DELETE') {
      const targetUserId = decodeURIComponent(pathname.replace('/api/admin/users/', ''));
      await handleAdminDeleteUser(targetUserId, req, res);
      return;
    }
    if (pathname === '/api/admin/categories' && req.method === 'GET') {
      await handleAdminListCategories(req, res);
      return;
    }
    if (pathname === '/api/admin/categories' && req.method === 'POST') {
      await handleAdminSaveCategory(null, req, res);
      return;
    }
    if (pathname.startsWith('/api/admin/categories/') && req.method === 'PUT') {
      const catId = decodeURIComponent(pathname.replace('/api/admin/categories/', ''));
      await handleAdminSaveCategory(catId, req, res);
      return;
    }
    if (pathname.startsWith('/api/admin/categories/') && req.method === 'DELETE') {
      const catId = decodeURIComponent(pathname.replace('/api/admin/categories/', ''));
      await handleAdminDeleteCategory(catId, req, res);
      return;
    }
    if (pathname === '/api/admin/stats' && req.method === 'GET') {
      await handleAdminStats(req, res);
      return;
    }
    if (pathname === '/api/admin/courses' && req.method === 'GET') {
      await handleAdminListCourses(req, res);
      return;
    }
    if (pathname === '/api/admin/courses' && req.method === 'POST') {
      await handleAdminSaveCourse(null, req, res);
      return;
    }
    if (pathname.startsWith('/api/admin/courses/') && pathname.endsWith('/publish') && req.method === 'POST') {
      const courseId = pathname.replace('/api/admin/courses/', '').replace('/publish', '');
      await handleAdminToggleCoursePublish(courseId, req, res);
      return;
    }
    if (pathname.startsWith('/api/admin/courses/') && req.method === 'PUT') {
      const courseId = pathname.replace('/api/admin/courses/', '');
      await handleAdminSaveCourse(courseId, req, res);
      return;
    }
    if (pathname.startsWith('/api/admin/courses/') && req.method === 'DELETE') {
      const courseId = pathname.replace('/api/admin/courses/', '');
      await handleAdminDeleteCourse(courseId, req, res);
      return;
    }

    // -------------------------------------------------------------
    // 4. GOOGLE DRIVE PRIVATE VIDEO STORAGE & STREAMING ENDPOINTS
    // -------------------------------------------------------------
    if (pathname === '/api/admin/storage/google-drive/auth' && req.method === 'GET') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      await handleDriveAuth(req, res, adminSession);
      return;
    }

    if (pathname === '/api/admin/storage/google-drive/callback' && req.method === 'GET') {
      await handleDriveCallback(rawUrl, req, res);
      return;
    }

    if (pathname === '/api/admin/storage/google-drive/status' && req.method === 'GET') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      await handleDriveStatus(req, res);
      return;
    }

    if (pathname === '/api/admin/storage/google-drive/disconnect' && req.method === 'POST') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      await handleDriveDisconnect(req, res);
      return;
    }

    // -------------------------------------------------------------
    // 4b. YOUTUBE DIRECT UPLOAD & PLAYBACK ENDPOINTS
    // -------------------------------------------------------------
    if (pathname === '/api/admin/storage/youtube/auth' && req.method === 'GET') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      await handleYouTubeAuth(req, res, adminSession);
      return;
    }

    if (pathname === '/api/admin/storage/youtube/callback' && req.method === 'GET') {
      await handleYouTubeCallback(rawUrl, req, res);
      return;
    }

    if (pathname === '/api/admin/storage/youtube/status' && req.method === 'GET') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      await handleYouTubeStatus(req, res);
      return;
    }

    if (pathname === '/api/admin/storage/youtube/disconnect' && req.method === 'POST') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      await handleYouTubeDisconnect(req, res);
      return;
    }

    if (pathname === '/api/admin/storage/youtube/create-upload-session' && req.method === 'POST') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      await handleYouTubeCreateUploadSession(req, res);
      return;
    }

    if (pathname === '/api/admin/storage/youtube/complete-upload' && req.method === 'POST') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      await handleYouTubeCompleteUpload(req, res);
      return;
    }

    if (pathname === '/api/admin/storage/youtube/video-status' && req.method === 'GET') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      await handleYouTubeVideoStatus(rawUrl, req, res);
      return;
    }

    if (pathname === '/api/admin/videos/initiate-upload' && req.method === 'POST') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      const body = await readJsonBody(req);
      const reqOrigin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
      await handleInitiateUpload(body, res, reqOrigin);
      return;
    }

    if (pathname === '/api/admin/videos/complete-upload' && req.method === 'POST') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      const body = await readJsonBody(req);
      await handleCompleteDirectUpload(body, res);
      return;
    }

    if (pathname === '/api/admin/videos/upload-chunk' && req.method === 'POST') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      await handleUploadChunk(req, res, parsedUrl);
      return;
    }

    if (pathname.startsWith('/api/admin/videos/') && req.method === 'DELETE') {
      const adminSession = await getAuthenticatedUser(req);
      if (!adminSession || adminSession.role !== 'ADMIN') {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: 'Admin authentication required.' }));
        return;
      }
      const lessonId = pathname.replace('/api/admin/videos/', '');
      await handleDeleteVideo(lessonId, res);
      return;
    }

    if (pathname.startsWith('/api/videos/stream/') && req.method === 'GET') {
      const lessonId = pathname.replace('/api/videos/stream/', '');
      await handleVideoStream(req, res, lessonId, getAuthenticatedUser);
      return;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Endpoint not found' }));
  } catch (err: any) {
    console.error('API execution error:', err);
    res.statusCode = 500;
    res.end(JSON.stringify({ error: err.message || 'Internal server error' }));
  }
}

// -------------------------------------------------------------
// Auth Handlers
// -------------------------------------------------------------

async function handleSignUp(req: IncomingMessage, res: ServerResponse) {
  const data = await readJsonBody(req);
  const { name, email, password, confirmPassword } = data;

  if (!name || !email || !password) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Please provide full name, email, and password.' }));
    return;
  }

  if (password.length < 6) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Password must be at least 6 characters long.' }));
    return;
  }

  if (confirmPassword && password !== confirmPassword) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Passwords do not match.' }));
    return;
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const cleanName = String(name).trim();

  const sql = getDb();
  const existing = await sql`SELECT id, google_id, password_hash FROM users WHERE LOWER(email) = LOWER(${cleanEmail});`;
  if (existing.length > 0) {
    res.statusCode = 409;
    if (!existing[0].password_hash && existing[0].google_id) {
      res.end(JSON.stringify({
        error: "This email is already registered via Google Sign-In. Please click 'Continue with Google' or use 'Forgot password?' to set a password."
      }));
    } else {
      res.end(JSON.stringify({ error: 'An account with this email address already exists.' }));
    }
    return;
  }

  const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const passwordHash = hashPassword(password);
  // Default role is strictly USER
  const role = 'USER';

  await sql`
    INSERT INTO users (id, name, email, password_hash, role, email_verified)
    VALUES (${userId}, ${cleanName}, ${cleanEmail}, ${passwordHash}, ${role}, TRUE);
  `;

  // Create initial profile row
  await sql`
    INSERT INTO user_profiles (user_id, bio)
    VALUES (${userId}, 'Enthusiastic baker learning with Strem.')
    ON CONFLICT (user_id) DO NOTHING;
  `;

  const sessionToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await sql`
    INSERT INTO sessions (id, user_id, role, expires_at)
    VALUES (${sessionToken}, ${userId}, ${role}, ${expiresAt.toISOString()});
  `;

  res.setHeader(
    'Set-Cookie',
    `strem_session=${sessionToken}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 24 * 3600}`
  );

  // Send welcome email to newly registered user before ending serverless response
  await dispatchEmailAsync(generateWelcomeEmail(cleanEmail, cleanName));

  res.statusCode = 201;
  res.end(
    JSON.stringify({
      success: true,
      user: {
        id: userId,
        name: cleanName,
        email: cleanEmail,
        role: 'USER',
        emailVerified: true
      },
      token: sessionToken,
      redirectTo: '/learn'
    })
  );
}

async function handleSignIn(req: IncomingMessage, res: ServerResponse) {
  const data = await readJsonBody(req);
  const { email, password } = data;

  if (!email || !password) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Email and password are required.' }));
    return;
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const now = Date.now();
  const record = loginRateLimitMap.get(cleanEmail);

  if (record && record.lockedUntil > now) {
    const secondsRemaining = Math.ceil((record.lockedUntil - now) / 1000);
    res.statusCode = 429;
    res.end(JSON.stringify({ error: `Too many failed attempts. Please try again in ${secondsRemaining}s.` }));
    return;
  }

  const sql = getDb();
  const users = await sql`
    SELECT id, name, email, password_hash, role, status, email_verified, google_id
    FROM users
    WHERE LOWER(email) = LOWER(${cleanEmail});
  `;

  if (users.length === 0) {
    recordFailedLogin(cleanEmail);
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Invalid email or password.' }));
    return;
  }

  const user = users[0];
  if (user.status && user.status !== 'active') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Your account has been suspended. Please contact support.' }));
    return;
  }

  if (!user.password_hash) {
    res.statusCode = 401;
    res.end(JSON.stringify({
      error: "This account was created via Google Sign-In and doesn't have a password yet. Click 'Continue with Google' or use 'Forgot password?' to set one."
    }));
    return;
  }

  const isValid = verifyPassword(password, user.password_hash);

  if (!isValid) {
    recordFailedLogin(cleanEmail);
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Invalid email or password.' }));
    return;
  }

  loginRateLimitMap.delete(cleanEmail);

  const sessionToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await sql`
    INSERT INTO sessions (id, user_id, role, expires_at)
    VALUES (${sessionToken}, ${user.id}, ${user.role}, ${expiresAt.toISOString()});
  `;

  res.setHeader(
    'Set-Cookie',
    `strem_session=${sessionToken}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 24 * 3600}`
  );

  const activeEnrollments = await sql`
    SELECT course_id FROM enrollments
    WHERE user_id = ${user.id}
      AND status = 'ACTIVE'
      AND (activated_at IS NULL OR activated_at >= NOW() - INTERVAL '3 months');
  `;

  const redirectTo = user.role === 'ADMIN' ? '/admin/dashboard' : '/learn';

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: user.email_verified,
        enrolledCourseIds: activeEnrollments.map((e: any) => e.course_id)
      },
      token: sessionToken,
      redirectTo
    })
  );
}

function recordFailedLogin(key: string) {
  const record = loginRateLimitMap.get(key) || { attempts: 0, lockedUntil: 0 };
  record.attempts += 1;
  if (record.attempts >= 5) {
    record.lockedUntil = Date.now() + 60 * 1000;
    record.attempts = 0;
  }
  loginRateLimitMap.set(key, record);
}

async function handleAuthMe(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 200;
    res.end(JSON.stringify({ authenticated: false, user: null }));
    return;
  }

  const sql = getDb();
  const profiles = await sql`SELECT phone, profile_image, bio FROM user_profiles WHERE user_id = ${session.userId};`;
  const prof = profiles[0] || {};

  const activeEnrollments = await sql`
    SELECT course_id FROM enrollments
    WHERE user_id = ${session.userId}
      AND status = 'ACTIVE'
      AND (activated_at IS NULL OR activated_at >= NOW() - INTERVAL '3 months');
  `;

  const token = extractSessionToken(req);

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      user: {
        id: session.userId,
        name: session.name,
        email: session.email,
        role: session.role,
        phone: prof.phone || '',
        avatar: prof.avatar || prof.profile_image || '',
        bio: prof.bio || '',
        enrolledCourseIds: activeEnrollments.map((e: any) => e.course_id)
      },
      token: token || undefined
    })
  );
}

async function handleSignOut(req: IncomingMessage, res: ServerResponse) {
  const token = extractSessionToken(req);
  if (token) {
    sessionCache.delete(token);
    try {
      const sql = getDb();
      await sql`DELETE FROM sessions WHERE id = ${token};`;
    } catch (e) {
      console.warn('Error deleting session row:', e);
    }
  }

  res.setHeader('Set-Cookie', 'strem_session=; HttpOnly; Path=/; Max-Age=0');
  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, message: 'Signed out successfully.' }));
}

async function ensurePasswordResetOtpTable() {
  const sql = getDb();
  await sql`
    CREATE TABLE IF NOT EXISTS password_reset_otps (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      verified BOOLEAN NOT NULL DEFAULT FALSE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
}

function hashOtpCode(email: string, otp: string): string {
  return crypto.createHash('sha256').update(`${otp.trim()}:${email.trim().toLowerCase()}`).digest('hex');
}

async function handleForgotPasswordSendOtp(req: IncomingMessage, res: ServerResponse) {
  const data = await readJsonBody(req);
  const cleanEmail = String(data.email || '').trim().toLowerCase();

  if (!cleanEmail || !cleanEmail.includes('@')) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Please enter a valid registered email address.' }));
    return;
  }

  const sql = getDb();
  const users = await sql`
    SELECT id, name, email, status
    FROM users
    WHERE LOWER(email) = LOWER(${cleanEmail})
    LIMIT 1;
  `;

  if (users.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'No account found with this email address.' }));
    return;
  }

  const user = users[0];
  if (user.status && user.status !== 'active') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'This account has been suspended. Please contact support.' }));
    return;
  }

  await ensurePasswordResetOtpTable();
  await sql`DELETE FROM password_reset_otps WHERE LOWER(email) = LOWER(${cleanEmail});`;

  const otpCode = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashOtpCode(cleanEmail, otpCode);
  const otpId = `otp_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  await sql`
    INSERT INTO password_reset_otps (id, email, otp_hash, attempts, verified, expires_at)
    VALUES (${otpId}, ${cleanEmail}, ${otpHash}, 0, FALSE, ${expiresAt});
  `;

  const emailResult = await sendTransactionalEmail(
    generatePasswordResetOtpEmail(user.email, user.name, otpCode)
  );

  if (!emailResult.sent) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: emailResult.reason || 'Failed to send OTP email. Please try again.' }));
    return;
  }

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, message: `A 6-digit OTP has been sent to ${cleanEmail}.` }));
}

async function handleForgotPasswordVerifyOtp(req: IncomingMessage, res: ServerResponse) {
  const data = await readJsonBody(req);
  const cleanEmail = String(data.email || '').trim().toLowerCase();
  const otp = String(data.otp || '').trim();

  if (!cleanEmail || !/^\d{6}$/.test(otp)) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Please enter a valid email and 6-digit OTP.' }));
    return;
  }

  await ensurePasswordResetOtpTable();
  const sql = getDb();
  const rows = await sql`
    SELECT id, otp_hash, attempts, expires_at
    FROM password_reset_otps
    WHERE LOWER(email) = LOWER(${cleanEmail})
    ORDER BY created_at DESC
    LIMIT 1;
  `;

  if (rows.length === 0) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'No active OTP found. Please request a new OTP.' }));
    return;
  }

  const record = rows[0];
  if (new Date(record.expires_at).getTime() <= Date.now()) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'This OTP has expired. Please request a new OTP.' }));
    return;
  }

  if (Number(record.attempts) >= 5) {
    res.statusCode = 429;
    res.end(JSON.stringify({ error: 'Too many invalid OTP attempts. Please request a new OTP.' }));
    return;
  }

  if (hashOtpCode(cleanEmail, otp) !== record.otp_hash) {
    await sql`UPDATE password_reset_otps SET attempts = attempts + 1 WHERE id = ${record.id};`;
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Incorrect OTP. Please check your email and try again.' }));
    return;
  }

  await sql`UPDATE password_reset_otps SET verified = TRUE WHERE id = ${record.id};`;

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, verified: true }));
}

async function handleForgotPasswordResetPassword(req: IncomingMessage, res: ServerResponse) {
  const data = await readJsonBody(req);
  const cleanEmail = String(data.email || '').trim().toLowerCase();
  const otp = String(data.otp || '').trim();
  const newPassword = String(data.newPassword || '');
  const confirmPassword = String(data.confirmPassword || '');

  if (!cleanEmail || !/^\d{6}$/.test(otp)) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Invalid OTP verification session. Please restart password reset.' }));
    return;
  }

  if (newPassword.length < 6) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Password must be at least 6 characters long.' }));
    return;
  }

  if (confirmPassword && newPassword !== confirmPassword) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Passwords do not match.' }));
    return;
  }

  await ensurePasswordResetOtpTable();
  const sql = getDb();
  const rows = await sql`
    SELECT id, otp_hash, attempts, verified, expires_at
    FROM password_reset_otps
    WHERE LOWER(email) = LOWER(${cleanEmail})
    ORDER BY created_at DESC
    LIMIT 1;
  `;

  if (rows.length === 0) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'OTP session not found. Please request a new OTP.' }));
    return;
  }

  const record = rows[0];
  if (new Date(record.expires_at).getTime() <= Date.now()) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'OTP expired. Please request a new OTP.' }));
    return;
  }

  if (Number(record.attempts) >= 5 || hashOtpCode(cleanEmail, otp) !== record.otp_hash) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Invalid OTP. Please verify your OTP again.' }));
    return;
  }

  const newHash = hashPassword(newPassword);
  await sql`
    UPDATE users
    SET password_hash = ${newHash},
        email_verified = TRUE,
        updated_at = NOW()
    WHERE LOWER(email) = LOWER(${cleanEmail});
  `;

  await sql`DELETE FROM password_reset_otps WHERE LOWER(email) = LOWER(${cleanEmail});`;
  loginRateLimitMap.delete(cleanEmail);

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, message: 'Your password has been updated. You can now sign in with your email and new password.' }));
}

// -------------------------------------------------------------
// User Profile Handlers
// -------------------------------------------------------------

async function handleUserProfile(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }

  const sql = getDb();
  const rows = await sql`
    SELECT u.id, u.name, u.email, u.role, u.email_verified, u.created_at,
           p.phone, p.profile_image, p.bio
    FROM users u
    LEFT JOIN user_profiles p ON u.id = p.user_id
    WHERE u.id = ${session.userId};
  `;

  res.statusCode = 200;
  res.end(JSON.stringify({ profile: rows[0] || null }));
}

async function handleUpdateUserProfile(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }

  const data = await readJsonBody(req);
  const { name, phone, bio, profileImage } = data;

  const sql = getDb();
  if (name) {
    await sql`UPDATE users SET name = ${name.trim()}, updated_at = NOW() WHERE id = ${session.userId};`;
  }

  await sql`
    INSERT INTO user_profiles (user_id, phone, profile_image, bio, updated_at)
    VALUES (${session.userId}, ${phone || null}, ${profileImage || null}, ${bio || null}, NOW())
    ON CONFLICT (user_id) DO UPDATE SET
      phone = COALESCE(EXCLUDED.phone, user_profiles.phone),
      profile_image = COALESCE(EXCLUDED.profile_image, user_profiles.profile_image),
      bio = COALESCE(EXCLUDED.bio, user_profiles.bio),
      updated_at = NOW();
  `;

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, message: 'Profile updated successfully.' }));
}

async function handleChangePassword(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }

  const data = await readJsonBody(req);
  const { currentPassword, newPassword } = data;

  if (!currentPassword || !newPassword || newPassword.length < 6) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Please provide valid current and new passwords (at least 6 characters).' }));
    return;
  }

  const sql = getDb();
  const users = await sql`SELECT password_hash FROM users WHERE id = ${session.userId};`;
  if (users.length === 0 || !verifyPassword(currentPassword, users[0].password_hash)) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Current password is incorrect.' }));
    return;
  }

  const newHash = hashPassword(newPassword);
  await sql`UPDATE users SET password_hash = ${newHash}, updated_at = NOW() WHERE id = ${session.userId};`;

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, message: 'Password updated successfully.' }));
}

// -------------------------------------------------------------
// WhatsApp E-Commerce Order Creation (CRITICAL BUSINESS FLOW)
// -------------------------------------------------------------

async function handleCreateWhatsAppOrder(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Please log in to purchase this course.' }));
    return;
  }

  const data = await readJsonBody(req);
  const { courseId } = data;

  if (!courseId) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Missing course ID.' }));
    return;
  }

  const sql = getDb();

  // Validate course & get actual price from Neon PostgreSQL (NOT frontend)
  const courses = await sql`
    SELECT id, title, slug, price, thumbnail, image
    FROM courses
    WHERE id = ${courseId} OR slug = ${courseId};
  `;

  if (courses.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Course not found in academy database.' }));
    return;
  }

  const course = courses[0];
  const actualAmount = Number(course.price) || 1;

  // Idempotency check: Reuse existing active pending order if created within the last 15 minutes
  const existingPending = await sql`
    SELECT o.id, o.order_number, o.total_amount, o.status, p.status as payment_status
    FROM orders o
    JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN payments p ON o.id = p.order_id
    WHERE o.user_id = ${session.userId}
      AND oi.course_id = ${course.id}
      AND o.status = 'PENDING'
      AND o.created_at > NOW() - INTERVAL '15 minutes'
    ORDER BY o.created_at DESC
    LIMIT 1;
  `;

  let orderId: string;
  let orderNumber: string;

  if (existingPending.length > 0) {
    orderId = existingPending[0].id;
    orderNumber = existingPending[0].order_number;
  } else {
    // Generate unique Order ID & Order Number
    const year = new Date().getFullYear();
    const randPart = Math.floor(10000 + Math.random() * 90000);
    orderNumber = `ORD-${year}-${randPart}`;
    orderId = `ord_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    // Create Order in Neon PostgreSQL (compatible with unified schema & legacy columns)
    await sql`
      INSERT INTO orders (id, order_number, user_id, order_type, status, total_amount, amount, course_id, course_title, payment_method)
      VALUES (${orderId}, ${orderNumber}, ${session.userId}, 'COURSE', 'PENDING', ${actualAmount}, ${actualAmount}, ${course.id}, ${course.title}, 'WHATSAPP_MANUAL');
    `;

    // Create Order Item
    await sql`
      INSERT INTO order_items (id, order_id, course_id, course_name_snapshot, price_at_purchase)
      VALUES (${`item_${orderId}`}, ${orderId}, ${course.id}, ${course.title}, ${actualAmount});
    `;

    // Create Payment Record (WHATSAPP_MANUAL, AWAITING_CONFIRMATION)
    await sql`
      INSERT INTO payments (id, order_id, payment_method, status)
      VALUES (${`pay_${orderId}`}, ${orderId}, 'WHATSAPP_MANUAL', 'AWAITING_CONFIRMATION');
    `;

    // Trigger email before ending response
    await dispatchEmailAsync(generateOrderCreatedEmail(session.email, session.name, orderNumber, course.title, actualAmount));
  }

  // Construct official WhatsApp concierge message with actual database values
  const whatsappNumber = '917397436722';
  const whatsappMessage = `Hello! I would like to purchase a course from Strem.

ORDER DETAILS:
User ID: ${session.userId}
Order ID: ${orderNumber}
Course ID: ${course.id}
Course Name: ${course.title}
Amount: ₹${actualAmount}

I would like to proceed with the payment.
Please guide me through the payment process.
Thank you!`;

  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;

  res.statusCode = 201;
  res.end(
    JSON.stringify({
      success: true,
      order: {
        id: orderId,
        orderNumber,
        userId: session.userId,
        courseId: course.id,
        courseTitle: course.title,
        amount: actualAmount,
        status: 'PENDING',
        paymentStatus: 'AWAITING_CONFIRMATION',
        whatsappUrl
      }
    })
  );
}

async function handleCreateRazorpayOrder(req: IncomingMessage, res: ServerResponse) {
  const data = await readJsonBody(req);
  const amountInRupees = Number(data?.amount);
  if (!Number.isFinite(amountInRupees) || amountInRupees <= 0) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Invalid payment amount.' }));
    return;
  }

  const keyId = (process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

  // Local dev without configured Razorpay credentials falls back to sandbox simulation
  if (!keyId || !keySecret || keyId === 'rzp_test_strem') {
    res.statusCode = 200;
    res.end(JSON.stringify({ fallback: true }));
    return;
  }

  const amountInPaise = Math.round(amountInRupees * 100);
  const currency = typeof data?.currency === 'string' && data.currency.trim() ? data.currency.trim().toUpperCase() : 'INR';
  const receipt =
    typeof data?.receipt === 'string' && data.receipt.trim()
      ? data.receipt.trim().slice(0, 40)
      : `rcpt_${Date.now()}`;
  const notes = data?.notes && typeof data.notes === 'object' ? data.notes : undefined;

  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
  const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount: amountInPaise,
      currency,
      receipt,
      payment_capture: 1, // 1 = Automatic Capture
      ...(notes ? { notes } : {})
    })
  });

  const rzpData: any = await rzpResp.json().catch(() => ({}));
  if (!rzpResp.ok || !rzpData?.id) {
    const errMsg = rzpData?.error?.description || rzpData?.error?.reason || 'Failed to create Razorpay order.';
    res.statusCode = 502;
    res.end(JSON.stringify({ error: errMsg }));
    return;
  }

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      orderId: rzpData.id,
      amount: rzpData.amount,
      currency: rzpData.currency,
      keyId
    })
  );
}

async function handleProcessRazorpayCoursePayment(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Please log in to complete purchase.' }));
    return;
  }

  const data = await readJsonBody(req);
  const { courseId, razorpayPaymentId, razorpayOrderId, razorpaySignature } = data;

  if (!courseId) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Missing course ID.' }));
    return;
  }

  // Verify Razorpay HMAC-SHA256 signature if RAZORPAY_KEY_SECRET and order/signature are provided
  const rzpSecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (rzpSecret && razorpayOrderId && razorpaySignature && razorpayPaymentId) {
    const expectedSig = crypto
      .createHmac('sha256', rzpSecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
    if (expectedSig !== razorpaySignature) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Razorpay payment signature verification failed.' }));
      return;
    }
  }

  const sql = getDb();

  // Validate course & retrieve official price
  const courses = await sql`
    SELECT id, title, slug, price, thumbnail, image
    FROM courses
    WHERE id = ${courseId} OR slug = ${courseId};
  `;

  if (courses.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Course not found in academy database.' }));
    return;
  }

  const course = courses[0];
  const actualAmount = Number(course.price) || 1;

  // Generate unique Order ID & Order Number
  const year = new Date().getFullYear();
  const randPart = Math.floor(10000 + Math.random() * 90000);
  const orderNumber = `ORD-${year}-${randPart}`;
  const orderId = `ord_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  // 1. Create Completed Order Record
  await sql`
    INSERT INTO orders (
      id, order_number, user_id, order_type, status,
      total_amount, amount, course_id, course_title,
      payment_method, approved_by, approved_at, created_at, updated_at
    ) VALUES (
      ${orderId}, ${orderNumber}, ${session.userId}, 'COURSE', 'COMPLETED',
      ${actualAmount}, ${actualAmount}, ${course.id}, ${course.title},
      'RAZORPAY', ${session.userId}, NOW(), NOW(), NOW()
    );
  `;

  // 2. Create Order Item
  await sql`
    INSERT INTO order_items (id, order_id, course_id, course_name_snapshot, price_at_purchase)
    VALUES (${`item_${orderId}`}, ${orderId}, ${course.id}, ${course.title}, ${actualAmount});
  `;

  // 3. Create Confirmed Payment Record
  const payId = `pay_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  await sql`
    INSERT INTO payments (id, order_id, payment_method, status, amount, confirmed_by, confirmed_at, created_at, updated_at)
    VALUES (${payId}, ${orderId}, 'RAZORPAY', 'CONFIRMED', ${actualAmount}, ${session.userId}, NOW(), NOW(), NOW());
  `;

  // 4. Instant Automated Course Enrollment Activation
  const enrollmentId = `enr_${session.userId}_${course.id}`;
  await sql`
    INSERT INTO enrollments (id, user_id, course_id, order_id, status, progress, activated_at)
    VALUES (${enrollmentId}, ${session.userId}, ${course.id}, ${orderId}, 'ACTIVE', 0, NOW())
    ON CONFLICT (user_id, course_id) DO UPDATE SET
      status = 'ACTIVE',
      order_id = EXCLUDED.order_id,
      activated_at = NOW();
  `;

  // 5. Send Instant Enrollment & Payment Confirmation Email asynchronously
  await dispatchEmailAsync(generateCourseActivatedEmail(session.email, session.name, course.title, orderNumber));

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      success: true,
      order: {
        id: orderId,
        orderNumber,
        userId: session.userId,
        courseId: course.id,
        courseTitle: course.title,
        amount: actualAmount,
        status: 'COMPLETED',
        paymentStatus: 'CONFIRMED',
        paymentId: razorpayPaymentId
      }
    })
  );
}

// -------------------------------------------------------------
// User Orders & Courses Handlers (Strict Data Isolation)
// -------------------------------------------------------------

async function handleUserOrders(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }

  const sql = getDb();
  // Server-side isolation: query ONLY by session.userId
  const orders = await sql`
    SELECT o.id, o.order_number, o.status as order_status, COALESCE(o.total_amount, o.amount, 499) as total_amount, o.created_at,
           oi.course_id, oi.course_name_snapshot as course_title,
           c.thumbnail as course_thumbnail, c.image as course_image,
           p.status as payment_status, p.payment_method,
           CASE WHEN e.status = 'ACTIVE' THEN 'UNLOCKED' ELSE 'LOCKED' END as course_access_status
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN courses c ON oi.course_id = c.id
    LEFT JOIN payments p ON o.id = p.order_id
    LEFT JOIN enrollments e ON e.user_id = o.user_id AND e.course_id = oi.course_id
    WHERE o.user_id = ${session.userId} AND COALESCE(o.order_type, 'COURSE') = 'COURSE'
    ORDER BY o.created_at DESC;
  `;

  // Add dynamic WhatsApp link for each pending order
  const ordersWithLinks = orders.map((o: any) => {
    const msg = `Hello! I have created an order with Strem.

ORDER DETAILS:
User ID: ${session.userId}
Order ID: ${o.order_number}
Course: ${o.course_title}
Amount: ₹${o.total_amount}

Please guide me through completing the payment.`;
    return {
      ...o,
      whatsappUrl: `https://wa.me/917397436722?text=${encodeURIComponent(msg)}`
    };
  });

  res.statusCode = 200;
  res.end(JSON.stringify({ orders: ordersWithLinks }));
}

async function handleUserCourses(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }

  const sql = getDb();
  // Server-side isolation: only returns courses with ACTIVE enrollments within 3-month access window
  const enrollments = await sql`
    SELECT e.id as enrollment_id, e.course_id, e.progress, e.completed_lessons, e.activated_at,
           c.title, c.slug, c.tag, c.thumbnail, c.image, c.instructor_name, c.total_duration,
           c.modules_count, c.lessons_count
    FROM enrollments e
    JOIN courses c ON e.course_id = c.id
    WHERE e.user_id = ${session.userId}
      AND e.status = 'ACTIVE'
      AND (e.activated_at IS NULL OR e.activated_at >= NOW() - INTERVAL '3 months')
    ORDER BY e.activated_at DESC;
  `;

  // Query actual completed lessons from lesson_progress for 100% real-time accuracy
  const progressRows = await sql`
    SELECT course_id, lesson_id
    FROM lesson_progress
    WHERE user_id = ${session.userId} AND completed = true;
  `;

  // Query total lesson counts per course
  const lessonCounts = await sql`
    SELECT course_id, COUNT(*) as count
    FROM lessons
    GROUP BY course_id;
  `;
  const countMap: Record<string, number> = {};
  lessonCounts.forEach((r: any) => {
    countMap[r.course_id] = Number(r.count);
  });

  const courses = enrollments.map((e: any) => {
    const fromProgressTable = progressRows
      .filter((p: any) => p.course_id === e.course_id)
      .map((p: any) => p.lesson_id);

    let storedLessons: string[] = [];
    if (Array.isArray(e.completed_lessons)) {
      storedLessons = e.completed_lessons;
    } else if (typeof e.completed_lessons === 'string') {
      try {
        const parsed = JSON.parse(e.completed_lessons);
        if (Array.isArray(parsed)) storedLessons = parsed;
      } catch { }
    }

    const uniqueCompleted = Array.from(new Set([...fromProgressTable, ...storedLessons]));
    const totalLessons = countMap[e.course_id] || Number(e.lessons_count) || (uniqueCompleted.length > 0 ? uniqueCompleted.length : 1);
    const computedProgress = totalLessons > 0
      ? Math.min(100, Math.round((uniqueCompleted.length / totalLessons) * 100))
      : 0;

    return {
      ...e,
      progress: computedProgress,
      completed_lessons: uniqueCompleted,
      lessons_count: totalLessons
    };
  });

  res.statusCode = 200;
  res.end(JSON.stringify({ courses }));
}

async function handleCourseClassroom(courseId: string, req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }

  const sql = getDb();

  // Find course
  const courses = await sql`
    SELECT *
    FROM courses
    WHERE id = ${courseId} OR slug = ${courseId};
  `;

  if (courses.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Course not found.' }));
    return;
  }

  const course = courses[0];

  // Role verification: must be ADMIN or have non-expired ACTIVE enrollment (3-month window)
  if (session.role !== 'ADMIN') {
    const enrollments = await sql`
      SELECT id, status FROM enrollments
      WHERE user_id = ${session.userId}
        AND course_id = ${course.id}
        AND status = 'ACTIVE'
        AND (activated_at IS NULL OR activated_at >= NOW() - INTERVAL '3 months');
    `;
    if (enrollments.length === 0) {
      res.statusCode = 403;
      res.end(JSON.stringify({ error: 'Course access locked or 3-month access period expired. Active enrollment required.' }));
      return;
    }
  }

  // Load modules & lessons
  const modules = await sql`
    SELECT id, title, description, order_num
    FROM modules
    WHERE course_id = ${course.id}
    ORDER BY order_num ASC;
  `;

  await ensureYouTubeSchema();
  const lessons = await sql`
    SELECT id, module_id, title, description, video_reference, duration, is_preview, status, order_num,
           video_provider, youtube_video_id, youtube_privacy_status, youtube_processing_status, video_status
    FROM lessons
    WHERE course_id = ${course.id}
    ORDER BY order_num ASC;
  `;

  // Attach lessons to modules with both snake_case and camelCase field aliases
  const modulesWithLessons = modules.map((m: any) => ({
    ...m,
    order: m.order_num,
    lessons: lessons
      .filter((l: any) => l.module_id === m.id)
      .map((l: any) => ({
        ...l,
        order: l.order_num,
        videoReference: l.video_reference || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        video_reference: l.video_reference || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        isPreview: l.is_preview,
        videoProvider: l.video_provider || (l.youtube_video_id ? 'youtube' : 'google_drive'),
        youtubeVideoId: l.youtube_video_id || undefined,
        youtubePrivacyStatus: l.youtube_privacy_status || undefined,
        youtubeProcessingStatus: l.youtube_processing_status || undefined,
        videoStatus: l.video_status || undefined
      }))
  }));

  // Load user progress
  const progressRows = await sql`
    SELECT lesson_id, completed, last_watched_at
    FROM lesson_progress
    WHERE user_id = ${session.userId} AND course_id = ${course.id};
  `;

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      course: {
        ...course,
        instructorName: 'Chef Anisha Arthur',
        instructor_name: 'Chef Anisha Arthur',
        instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem.',
        instructorAvatar: '/images/chef-anisha.jpg',
        instructor_avatar: '/images/chef-anisha.jpg',
        shortDescription: course.short_description || course.description,
        learningOutcomes: Array.isArray(course.learning_outcomes) ? course.learning_outcomes : (Array.isArray(course.learningOutcomes) ? course.learningOutcomes : []),
        learning_outcomes: Array.isArray(course.learning_outcomes) ? course.learning_outcomes : [],
        prerequisites: Array.isArray(course.prerequisites) ? course.prerequisites : [],
        equipmentNeeded: Array.isArray(course.equipment_needed) ? course.equipment_needed : (Array.isArray(course.equipmentNeeded) ? course.equipmentNeeded : []),
        equipment_needed: Array.isArray(course.equipment_needed) ? course.equipment_needed : [],
        resources: Array.isArray(course.resources) ? course.resources : [],
        modules: modulesWithLessons
      },
      progress: progressRows
    })
  );
}

async function handleUserProgress(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }

  const data = await readJsonBody(req);
  const { courseId, lessonId, completed } = data;

  if (!courseId || !lessonId) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Course ID and Lesson ID are required.' }));
    return;
  }

  const sql = getDb();
  const progressId = `prog_${session.userId}_${lessonId}`;

  // 1. Upsert into lesson_progress
  await sql`
    INSERT INTO lesson_progress (id, user_id, course_id, lesson_id, completed, last_watched_at, updated_at)
    VALUES (${progressId}, ${session.userId}, ${courseId}, ${lessonId}, ${Boolean(completed)}, NOW(), NOW())
    ON CONFLICT (user_id, lesson_id) DO UPDATE SET
      completed = EXCLUDED.completed,
      last_watched_at = NOW(),
      updated_at = NOW();
  `;

  // 2. Query all currently completed lessons for this user & course
  const completedRows = await sql`
    SELECT lesson_id
    FROM lesson_progress
    WHERE user_id = ${session.userId} AND course_id = ${courseId} AND completed = true;
  `;
  const completedLessonIds = completedRows.map((r: any) => r.lesson_id);

  // 3. Count total lessons for this course
  const lessonRows = await sql`
    SELECT id
    FROM lessons
    WHERE course_id = ${courseId};
  `;
  const totalLessons = lessonRows.length > 0 ? lessonRows.length : 1;
  const progressPercentage = Math.min(100, Math.round((completedLessonIds.length / totalLessons) * 100));

  // 4. Update enrollments table in Neon DB & send 100% completion congratulations once
  try {
    const prevRows = await sql`
      SELECT progress FROM enrollments WHERE user_id = ${session.userId} AND course_id = ${courseId} LIMIT 1;
    `;
    const prevProgress = Number(prevRows[0]?.progress || 0);

    await sql`
      UPDATE enrollments
      SET progress = ${progressPercentage},
          completed_lessons = ${JSON.stringify(completedLessonIds)}
      WHERE user_id = ${session.userId} AND course_id = ${courseId};
    `;

    if (progressPercentage === 100 && prevProgress < 100) {
      const courseRows = await sql`SELECT title FROM courses WHERE id = ${courseId} LIMIT 1;`;
      const courseTitle = courseRows[0]?.title || 'your course';
      await dispatchEmailAsync(generateCourseCompletedEmail(session.email, session.name, courseTitle));
    }
  } catch (err) {
    console.warn('Could not update enrollments progress column:', err);
  }

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      success: true,
      message: 'Progress saved successfully.',
      progress: progressPercentage,
      completedLessons: completedLessonIds
    })
  );
}

// -------------------------------------------------------------
// Course Catalog Handlers (Read-Only)
// -------------------------------------------------------------

async function handleListCourses(res: ServerResponse) {
  const sql = getDb();
  const rows = await sql`
    SELECT id, title, slug, tag, short_description, description, thumbnail, image, preview_media,
           category_id, category_name, instructor_name, instructor_avatar, skill_level,
           price, original_price, rating, reviews_count, status, featured, total_duration,
           modules_count, lessons_count, created_at
    FROM courses
    WHERE status = 'published'
    ORDER BY created_at DESC;
  `;

  const courses = rows.map((c: any) => {
    const ratingNum = Number(c.rating) || 4.9;
    const priceNum = Number(c.price) || 499;
    const originalPriceNum = Number(c.original_price) || 1499;
    const reviewsNum = Number(c.reviews_count) || 0;
    const modCount = c.modules_count !== null && c.modules_count !== undefined ? Number(c.modules_count) : 0;
    const lesCount = c.lessons_count !== null && c.lessons_count !== undefined ? Number(c.lessons_count) : 0;

    return {
      ...c,
      price: priceNum,
      originalPrice: originalPriceNum,
      original_price: originalPriceNum,
      rating: ratingNum,
      reviewsCount: reviewsNum,
      reviewCount: reviewsNum,
      reviews_count: reviewsNum,
      moduleCount: modCount,
      modulesCount: modCount,
      modules_count: modCount,
      lessonCount: lesCount,
      lessonsCount: lesCount,
      resources: Array.isArray(c.resources) ? c.resources : [],
      lessons_count: lesCount,
      categoryId: c.category_id,
      categoryName: c.category_name,
      shortDescription: c.short_description,
      previewMedia: c.preview_media,
      totalDuration: c.total_duration,
      skillLevel: c.skill_level,
      instructorName: 'Chef Anisha Arthur',
      instructor_name: 'Chef Anisha Arthur',
      instructorAvatar: '/images/chef-anisha.jpg',
      instructor_avatar: '/images/chef-anisha.jpg',
      instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem.'
    };
  });

  res.statusCode = 200;
  res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=600');
  res.setHeader('CDN-Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
  res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
  res.end(JSON.stringify({ courses }));
}

async function handleGetCourseDetail(idOrSlug: string, res: ServerResponse) {
  const sql = getDb();
  const clean = (idOrSlug || '').trim();
  const courses = await sql`
    SELECT * FROM courses
    WHERE id = ${clean} OR slug = ${clean} OR LOWER(slug) = LOWER(${clean}) OR LOWER(id) = LOWER(${clean});
  `;

  if (courses.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Course not found.' }));
    return;
  }

  const course = courses[0];
  const modules = await sql`
    SELECT id, title, description, order_num FROM modules
    WHERE course_id = ${course.id} ORDER BY order_num ASC;
  `;
  await ensureYouTubeSchema();
  const lessons = await sql`
    SELECT id, module_id, title, description, video_reference, duration, is_preview, status, order_num,
           drive_file_id, video_filename, video_size,
           video_provider, youtube_video_id, youtube_privacy_status, youtube_processing_status, video_status
    FROM lessons WHERE course_id = ${course.id} ORDER BY order_num ASC;
  `;

  const modulesWithLessons = modules.map((m: any) => ({
    ...m,
    order: m.order_num,
    lessons: lessons
      .filter((l: any) => l.module_id === m.id)
      .map((l: any) => ({
        ...l,
        order: l.order_num,
        videoReference: l.video_reference,
        isPreview: l.is_preview,
        driveFileId: l.drive_file_id,
        videoFilename: l.video_filename,
        videoSize: l.video_size ? Number(l.video_size) : undefined,
        videoProvider: l.video_provider || (l.youtube_video_id ? 'youtube' : 'google_drive'),
        youtubeVideoId: l.youtube_video_id || undefined,
        youtubePrivacyStatus: l.youtube_privacy_status || undefined,
        youtubeProcessingStatus: l.youtube_processing_status || undefined,
        videoStatus: l.video_status || undefined
      }))
  }));

  const ratingNum = Number(course.rating) || 4.9;
  const priceNum = Number(course.price) || 499;
  const originalPriceNum = Number(course.original_price) || 1499;
  const reviewsNum = Number(course.reviews_count) || 0;
  const modCount = Number(course.modules_count) || modules.length;
  const lesCount = Number(course.lessons_count) || lessons.length;

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      course: {
        ...course,
        price: priceNum,
        originalPrice: originalPriceNum,
        original_price: originalPriceNum,
        rating: ratingNum,
        reviewsCount: reviewsNum,
        reviewCount: reviewsNum,
        reviews_count: reviewsNum,
        moduleCount: modCount,
        modulesCount: modCount,
        modules_count: modCount,
        lessonCount: lesCount,
        resources: Array.isArray(course.resources) ? course.resources : [],
        lessonsCount: lesCount,
        lessons_count: lesCount,
        categoryId: course.category_id,
        categoryName: course.category_name,
        shortDescription: course.short_description,
        previewMedia: course.preview_media,
        totalDuration: course.total_duration,
        skillLevel: course.skill_level,
        instructorName: 'Chef Anisha Arthur',
        instructor_name: 'Chef Anisha Arthur',
        instructorAvatar: '/images/chef-anisha.jpg',
        instructor_avatar: '/images/chef-anisha.jpg',
        instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem.',
        learningOutcomes: Array.isArray(course.learning_outcomes) ? course.learning_outcomes : (Array.isArray(course.learningOutcomes) ? course.learningOutcomes : []),
        learning_outcomes: Array.isArray(course.learning_outcomes) ? course.learning_outcomes : [],
        prerequisites: Array.isArray(course.prerequisites) ? course.prerequisites : [],
        equipmentNeeded: Array.isArray(course.equipment_needed) ? course.equipment_needed : (Array.isArray(course.equipmentNeeded) ? course.equipmentNeeded : []),
        equipment_needed: Array.isArray(course.equipment_needed) ? course.equipment_needed : [],
        modules: modulesWithLessons
      }
    })
  );
}

// -------------------------------------------------------------
// Admin Management Handlers (Strict Role Check)
// -------------------------------------------------------------

async function handleAdminOrders(parsedUrl: URL, req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }
  if (session.role !== 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
    return;
  }

  const statusFilter = parsedUrl.searchParams.get('status') || 'all';
  const searchQuery = (parsedUrl.searchParams.get('search') || '').trim().toLowerCase();

  const sql = getDb();
  let query = sql`
    SELECT o.id, o.order_number, o.user_id, o.status as order_status, COALESCE(o.total_amount, o.amount, 499) as total_amount, o.approved_by, o.approved_at, o.created_at,
           u.name as customer_name, u.email as customer_email,
           p.phone as customer_phone,
           oi.course_id, oi.course_name_snapshot as course_name,
           c.thumbnail as course_thumbnail,
           pay.status as payment_status, pay.payment_method,
           CASE WHEN e.status = 'ACTIVE' THEN 'ACTIVE' ELSE 'LOCKED' END as course_access_status
    FROM orders o
    JOIN users u ON o.user_id = u.id
    LEFT JOIN user_profiles p ON u.id = p.user_id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN courses c ON oi.course_id = c.id
    LEFT JOIN payments pay ON o.id = pay.order_id
    LEFT JOIN enrollments e ON e.user_id = o.user_id AND e.course_id = oi.course_id
    WHERE COALESCE(o.order_type, 'COURSE') = 'COURSE'
    ORDER BY o.created_at DESC;
  `;

  const allOrders = await query;

  let filtered = allOrders;
  if (statusFilter !== 'all') {
    filtered = filtered.filter((o: any) => {
      if (statusFilter === 'pending') return o.order_status === 'PENDING';
      if (statusFilter === 'confirmed') return o.order_status === 'COMPLETED';
      if (statusFilter === 'cancelled') return o.order_status === 'CANCELLED';
      if (statusFilter === 'refunded') return o.order_status === 'REFUNDED';
      return true;
    });
  }

  if (searchQuery) {
    filtered = filtered.filter((o: any) =>
      (o.order_number || '').toLowerCase().includes(searchQuery) ||
      (o.user_id || '').toLowerCase().includes(searchQuery) ||
      (o.customer_email || '').toLowerCase().includes(searchQuery) ||
      (o.customer_name || '').toLowerCase().includes(searchQuery) ||
      (o.course_name || '').toLowerCase().includes(searchQuery)
    );
  }

  res.statusCode = 200;
  res.end(JSON.stringify({ orders: filtered, total: filtered.length }));
}

async function handleAdminConfirmPayment(orderId: string, req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }
  if (session.role !== 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
    return;
  }

  const sql = getDb();

  // Retrieve order details
  const orders = await sql`
    SELECT o.id, o.order_number, o.user_id, COALESCE(o.order_type, 'COURSE') as order_type, o.status, oi.course_id, oi.course_name_snapshot, u.name, u.email
    FROM orders o
    JOIN users u ON o.user_id = u.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    WHERE o.id = ${orderId} OR o.order_number = ${orderId};
  `;

  if (orders.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Order not found.' }));
    return;
  }

  const ord = orders[0];
  if (ord.order_type === 'PRODUCT') {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Physical product orders cannot use course WhatsApp confirmation.' }));
    return;
  }

  if (ord.status === 'CANCELLED' || ord.status === 'REFUNDED') {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: `Cannot activate an order with status ${ord.status}.` }));
    return;
  }

  if (ord.status === 'COMPLETED') {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Order payment is already confirmed and active.' }));
    return;
  }

  // Transaction: Update Order, Update Payment, Create/Activate Enrollment, Log Audit
  await sql`
    UPDATE orders
    SET status = 'COMPLETED', approved_by = ${session.userId}, approved_at = NOW(), updated_at = NOW()
    WHERE id = ${ord.id};
  `;

  await sql`
    UPDATE payments
    SET status = 'CONFIRMED', confirmed_by = ${session.userId}, confirmed_at = NOW(), updated_at = NOW()
    WHERE order_id = ${ord.id};
  `;

  const enrollmentId = `enr_${ord.user_id}_${ord.course_id}`;
  await sql`
    INSERT INTO enrollments (id, user_id, course_id, order_id, status, progress, activated_at)
    VALUES (${enrollmentId}, ${ord.user_id}, ${ord.course_id}, ${ord.id}, 'ACTIVE', 0, NOW())
    ON CONFLICT (user_id, course_id) DO UPDATE SET
      status = 'ACTIVE',
      order_id = EXCLUDED.order_id,
      activated_at = NOW();
  `;

  await sql`
    INSERT INTO admin_audit_logs (id, admin_user_id, order_id, action, previous_status, new_status)
    VALUES (${`audit_${Date.now()}`}, ${session.userId}, ${ord.id}, 'CONFIRM_PAYMENT_AND_ACTIVATE', ${ord.status}, 'COMPLETED');
  `;

  // Dispatch notification before ending response
  await dispatchEmailAsync(generateCourseActivatedEmail(ord.email, ord.name, ord.course_name_snapshot, ord.order_number));

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      success: true,
      message: 'Payment confirmed successfully. Course has been unlocked for the student.'
    })
  );
}

async function handleAdminCancelOrder(orderId: string, req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }
  if (session.role !== 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
    return;
  }

  const sql = getDb();
  const orders = await sql`
    SELECT o.id, o.order_number, o.status, oi.course_name_snapshot, u.name, u.email
    FROM orders o
    LEFT JOIN users u ON o.user_id = u.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    WHERE o.id = ${orderId} OR o.order_number = ${orderId}
    LIMIT 1;
  `;
  if (orders.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Order not found.' }));
    return;
  }

  const ord = orders[0];
  await sql`UPDATE orders SET status = 'CANCELLED', updated_at = NOW() WHERE id = ${ord.id};`;
  await sql`UPDATE payments SET status = 'NOT_CONFIRMED', updated_at = NOW() WHERE order_id = ${ord.id};`;

  await sql`
    INSERT INTO admin_audit_logs (id, admin_user_id, order_id, action, previous_status, new_status)
    VALUES (${`audit_${Date.now()}`}, ${session.userId}, ${ord.id}, 'CANCEL_ORDER', ${ord.status}, 'CANCELLED');
  `;

  if (ord.email && ord.course_name_snapshot) {
    await dispatchEmailAsync(generateCourseCancelledEmail(ord.email, ord.name || 'Student', ord.course_name_snapshot, ord.order_number));
  }

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, message: 'Order has been cancelled.' }));
}

async function handleAdminRefundOrder(orderId: string, req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }
  if (session.role !== 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
    return;
  }

  const sql = getDb();
  const orders = await sql`
    SELECT o.id, o.user_id, o.status, oi.course_id
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    WHERE o.id = ${orderId} OR o.order_number = ${orderId};
  `;

  if (orders.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Order not found.' }));
    return;
  }

  const ord = orders[0];
  await sql`UPDATE orders SET status = 'REFUNDED', updated_at = NOW() WHERE id = ${ord.id};`;
  await sql`UPDATE payments SET status = 'REFUNDED', updated_at = NOW() WHERE order_id = ${ord.id};`;
  await sql`UPDATE enrollments SET status = 'REVOKED' WHERE user_id = ${ord.user_id} AND course_id = ${ord.course_id};`;

  await sql`
    INSERT INTO admin_audit_logs (id, admin_user_id, order_id, action, previous_status, new_status)
    VALUES (${`audit_${Date.now()}`}, ${session.userId}, ${ord.id}, 'RECORD_REFUND', ${ord.status}, 'REFUNDED');
  `;

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, message: 'Order refunded and course access revoked.' }));
}

async function handleAdminUsers(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }
  if (session.role !== 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
    return;
  }

  const sql = getDb();
  const users = await sql`
    SELECT u.id, u.name, u.email, u.role, u.email_verified,
           COALESCE(u.status, 'active') as status,
           u.created_at,
           p.phone, p.bio,
           COALESCE(p.profile_image, p.avatar) as avatar,
           COUNT(e.id)::int as active_enrollments_count
    FROM users u
    LEFT JOIN user_profiles p ON u.id = p.user_id
    LEFT JOIN enrollments e ON u.id = e.user_id AND e.status = 'ACTIVE' AND (e.activated_at IS NULL OR e.activated_at >= NOW() - INTERVAL '3 months')
    GROUP BY u.id, u.status, p.phone, p.bio, p.profile_image, p.avatar
    ORDER BY u.created_at DESC;
  `;

  res.statusCode = 200;
  res.end(JSON.stringify({ users }));
}

async function handleAdminToggleUserStatus(targetUserId: string, req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }
  if (session.role !== 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
    return;
  }

  const data = await readJsonBody(req);
  const nextStatus = data.status === 'suspended' ? 'suspended' : 'active';

  const sql = getDb();
  await sql`
    UPDATE users
    SET status = ${nextStatus}, updated_at = NOW()
    WHERE id = ${targetUserId};
  `;

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, status: nextStatus }));
}

async function handleAdminStats(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }
  if (session.role !== 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
    return;
  }

  const sql = getDb();
  const stats = await sql`
    SELECT
      (SELECT COUNT(*)::int FROM users WHERE role = 'USER') as total_students,
      (SELECT COUNT(*)::int FROM orders) as total_orders,
      (SELECT COUNT(*)::int FROM orders WHERE status = 'PENDING') as pending_requests,
      (SELECT COUNT(*)::int FROM enrollments WHERE status = 'ACTIVE' AND (activated_at IS NULL OR activated_at >= NOW() - INTERVAL '3 months')) as active_enrollments,
      (SELECT COALESCE(SUM(total_amount), 0)::numeric FROM orders WHERE status = 'COMPLETED') as confirmed_revenue;
  `;

  res.statusCode = 200;
  res.end(JSON.stringify({ stats: stats[0] }));
}

async function handleAdminListCourses(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }
  if (session.role !== 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
    return;
  }

  const sql = getDb();
  const [rows, modRows, lesRows] = await Promise.all([
    sql`
      SELECT id, title, slug, tag, short_description, description, thumbnail, image, preview_media,
             category_id, category_name, instructor_name, instructor_avatar, skill_level,
             price, original_price, rating, reviews_count, status, featured, total_duration,
             modules_count, lessons_count, created_at, updated_at
      FROM courses
      ORDER BY created_at DESC;
    `,
    sql`
      SELECT id, course_id, title, description, order_num
      FROM modules
      ORDER BY order_num ASC;
    `,
    sql`
      SELECT id, module_id, course_id, title, description, video_reference, duration, is_preview,
             status, order_num, drive_file_id, video_filename, video_size,
             video_provider, youtube_video_id, youtube_privacy_status, youtube_processing_status, video_status
      FROM lessons
      ORDER BY order_num ASC;
    `
  ]);

  const lessonsByMod = new Map<string, any[]>();
  for (const l of lesRows) {
    const formatted = {
      id: l.id,
      moduleId: l.module_id,
      title: l.title,
      description: l.description || '',
      videoReference: l.video_reference || '',
      duration: l.duration || '15:00',
      isPreview: Boolean(l.is_preview),
      status: l.status || 'published',
      order: Number(l.order_num || 1),
      driveFileId: l.drive_file_id || undefined,
      videoFilename: l.video_filename || undefined,
      videoSize: l.video_size ? Number(l.video_size) : undefined,
      videoProvider: l.video_provider || (l.youtube_video_id ? 'youtube' : 'google_drive'),
      youtubeVideoId: l.youtube_video_id || undefined,
      youtubePrivacyStatus: l.youtube_privacy_status || undefined,
      youtubeProcessingStatus: l.youtube_processing_status || undefined,
      videoStatus: l.video_status || undefined
    };
    const arr = lessonsByMod.get(l.module_id) || [];
    arr.push(formatted);
    lessonsByMod.set(l.module_id, arr);
  }

  const modulesByCourse = new Map<string, any[]>();
  for (const m of modRows) {
    const formattedMod = {
      id: m.id,
      courseId: m.course_id,
      title: m.title,
      description: m.description || '',
      order: Number(m.order_num || 1),
      lessons: lessonsByMod.get(m.id) || []
    };
    const arr = modulesByCourse.get(m.course_id) || [];
    arr.push(formattedMod);
    modulesByCourse.set(m.course_id, arr);
  }

  const courses = rows.map((c: any) => {
    const ratingNum = Number(c.rating) || 4.9;
    const priceNum = Number(c.price) || 499;
    const originalPriceNum = Number(c.original_price) || 1499;
    const reviewsNum = Number(c.reviews_count) || 0;
    const courseModules = modulesByCourse.get(c.id) || [];
    const modCount = courseModules.length > 0 ? courseModules.length : (c.modules_count !== null && c.modules_count !== undefined ? Number(c.modules_count) : 0);
    const lesCount = courseModules.length > 0
      ? courseModules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0)
      : (c.lessons_count !== null && c.lessons_count !== undefined ? Number(c.lessons_count) : 0);

    return {
      ...c,
      price: priceNum,
      originalPrice: originalPriceNum,
      original_price: originalPriceNum,
      rating: ratingNum,
      reviewsCount: reviewsNum,
      reviewCount: reviewsNum,
      reviews_count: reviewsNum,
      moduleCount: modCount,
      modulesCount: modCount,
      modules_count: modCount,
      lessonCount: lesCount,
      lessonsCount: lesCount,
      resources: Array.isArray(c.resources) ? c.resources : [],
      lessons_count: lesCount,
      categoryId: c.category_id,
      categoryName: c.category_name,
      shortDescription: c.short_description,
      previewMedia: c.preview_media,
      totalDuration: c.total_duration,
      skillLevel: c.skill_level,
      instructorName: 'Chef Anisha Arthur',
      instructor_name: 'Chef Anisha Arthur',
      instructorAvatar: '/images/chef-anisha.jpg',
      instructor_avatar: '/images/chef-anisha.jpg',
      instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem.',
      learningOutcomes: Array.isArray(c.learning_outcomes) ? c.learning_outcomes : [],
      learning_outcomes: Array.isArray(c.learning_outcomes) ? c.learning_outcomes : [],
      prerequisites: Array.isArray(c.prerequisites) ? c.prerequisites : [],
      equipmentNeeded: Array.isArray(c.equipment_needed) ? c.equipment_needed : [],
      equipment_needed: Array.isArray(c.equipment_needed) ? c.equipment_needed : [],
      modules: courseModules
    };
  });

  res.statusCode = 200;
  res.end(JSON.stringify({ courses }));
}

async function handleAdminSaveCourse(targetCourseId: string | null, req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }
  if (session.role !== 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
    return;
  }

  const data = await readJsonBody(req);
  const sql = getDb();

  const title = (data.title || '').trim();
  if (!title) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Course title is required.' }));
    return;
  }

  // 1. Resolve real primary key if this course already exists by targetCourseId, id, or slug
  const lookupKey = (targetCourseId || data.id || data.slug || '').trim();
  let existingCourse: any = null;
  if (lookupKey) {
    const existing = await sql`
      SELECT id, slug FROM courses 
      WHERE id = ${lookupKey} OR slug = ${lookupKey} OR LOWER(slug) = LOWER(${lookupKey}) OR LOWER(id) = LOWER(${lookupKey})
      LIMIT 1;
    `;
    if (existing.length > 0) {
      existingCourse = existing[0];
    }
  }

  const courseId = existingCourse?.id || targetCourseId || data.id || `course-${Date.now()}`;
  let slug = (data.slug || existingCourse?.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')).trim();

  // Prevent unique slug collision with any OTHER course
  const slugOwner = await sql`
    SELECT id FROM courses WHERE (slug = ${slug} OR LOWER(slug) = LOWER(${slug})) AND id != ${courseId} LIMIT 1;
  `;
  if (slugOwner.length > 0) {
    slug = `${slug}-${Date.now().toString().slice(-4)}`;
  }

  const tag = (data.tag || 'Masterclass').trim();
  const shortDescription = (data.shortDescription || data.short_description || '').trim();
  const description = (data.description || '').trim();
  const thumbnail = data.thumbnail || data.image || '/images/hero-cake.png';
  const image = data.image || thumbnail;
  const previewMedia = data.previewMedia || data.preview_media || '';
  let categoryId = data.categoryId || data.category_id || 'cat-1';
  let categoryName = (data.categoryName || data.category_name || 'Cake Baking').trim() || 'Cake Baking';

  // Ensure the referenced category exists in PostgreSQL so courses_category_id_fkey never fails
  const existingCatById = await sql`SELECT id, name FROM categories WHERE id = ${categoryId} LIMIT 1;`;
  if (existingCatById.length > 0) {
    categoryName = existingCatById[0].name || categoryName;
  } else {
    const existingCatByName = await sql`
      SELECT id, name FROM categories WHERE LOWER(name) = LOWER(${categoryName}) LIMIT 1;
    `;
    if (existingCatByName.length > 0) {
      categoryId = existingCatByName[0].id;
      categoryName = existingCatByName[0].name;
    } else {
      const baseCatSlug = categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'cake-baking';
      const slugConflict = await sql`SELECT id FROM categories WHERE slug = ${baseCatSlug} LIMIT 1;`;
      const finalCatSlug = slugConflict.length > 0 ? `${baseCatSlug}-${Date.now().toString().slice(-4)}` : baseCatSlug;
      await sql`
        INSERT INTO categories (id, name, slug, description, image, status, course_count, created_at, updated_at)
        VALUES (
          ${categoryId},
          ${categoryName},
          ${finalCatSlug},
          ${`${categoryName} masterclasses and techniques.`},
          '/images/hero-cake.png',
          'active',
          0,
          NOW(),
          NOW()
        )
        ON CONFLICT (id) DO NOTHING;
      `;
    }
  }
  const instructorName = 'Chef Anisha Arthur';
  const instructorBio = 'Founder, Executive Pastry Chef & Creative Director at Strem.';
  const skillLevel = data.skillLevel || data.skill_level || 'All Levels';
  const price = Number(data.price) || 499;
  const originalPrice = Number(data.originalPrice || data.original_price) || 1499;
  const status = data.status === 'draft' ? 'draft' : 'published';
  const featured = Boolean(data.featured);
  const totalDuration = data.totalDuration || data.total_duration || '2h 30m';

  const incomingModules = Array.isArray(data.modules) ? data.modules : [];
  const modulesCount = incomingModules.length;
  const lessonsCount = incomingModules.reduce((acc: number, m: any) => acc + (Array.isArray(m.lessons) ? m.lessons.length : 0), 0);

  const hasOutcomes = Array.isArray(data.learningOutcomes) || Array.isArray(data.learning_outcomes);
  const hasPrereqs = Array.isArray(data.prerequisites);
  const hasEquipment = Array.isArray(data.equipmentNeeded) || Array.isArray(data.equipment_needed);
  const hasResources = Array.isArray(data.resources);

  const incomingOutcomes = Array.isArray(data.learningOutcomes) ? data.learningOutcomes : (Array.isArray(data.learning_outcomes) ? data.learning_outcomes : []);
  const incomingPrereqs = Array.isArray(data.prerequisites) ? data.prerequisites : [];
  const incomingEquipment = Array.isArray(data.equipmentNeeded) ? data.equipmentNeeded : (Array.isArray(data.equipment_needed) ? data.equipment_needed : []);
  const incomingResources = Array.isArray(data.resources) ? data.resources : [];

  // Upsert course in Neon PostgreSQL
  await sql`
    INSERT INTO courses (
      id, title, slug, tag, short_description, description,
      thumbnail, image, preview_media, category_id, category_name,
      instructor_name, instructor_bio, instructor_avatar, skill_level,
      price, original_price, rating, reviews_count, status, featured,
      total_duration, modules_count, lessons_count, created_at, updated_at
    ) VALUES (
      ${courseId}, ${title}, ${slug}, ${tag}, ${shortDescription}, ${description},
      ${thumbnail}, ${image}, ${previewMedia}, ${categoryId}, ${categoryName},
      ${instructorName}, ${instructorBio}, '/images/chef-anisha.jpg', ${skillLevel},
      ${price}, ${originalPrice}, 4.9, 0, ${status}, ${featured},
      ${totalDuration}, ${modulesCount}, ${lessonsCount}, NOW(), NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      slug = EXCLUDED.slug,
      tag = EXCLUDED.tag,
      short_description = EXCLUDED.short_description,
      description = EXCLUDED.description,
      thumbnail = EXCLUDED.thumbnail,
      image = EXCLUDED.image,
      preview_media = EXCLUDED.preview_media,
      category_id = EXCLUDED.category_id,
      category_name = EXCLUDED.category_name,
      instructor_name = EXCLUDED.instructor_name,
      instructor_bio = EXCLUDED.instructor_bio,
      skill_level = EXCLUDED.skill_level,
      price = EXCLUDED.price,
      original_price = EXCLUDED.original_price,
      status = EXCLUDED.status,
      featured = EXCLUDED.featured,
      total_duration = EXCLUDED.total_duration,
      modules_count = EXCLUDED.modules_count,
      lessons_count = EXCLUDED.lessons_count,
      updated_at = NOW();
  `;

  // Upsert dynamic learning outcomes, requirements, and course downloadable resources
  // Only overwrite fields explicitly provided in payload so partial updates never wipe them.
  if (hasOutcomes || hasPrereqs || hasEquipment || hasResources) {
    try {
      await sql`
        UPDATE courses SET
          learning_outcomes = CASE WHEN ${hasOutcomes} THEN ${JSON.stringify(incomingOutcomes)}::jsonb ELSE COALESCE(learning_outcomes, '[]'::jsonb) END,
          prerequisites = CASE WHEN ${hasPrereqs} THEN ${JSON.stringify(incomingPrereqs)}::jsonb ELSE COALESCE(prerequisites, '[]'::jsonb) END,
          equipment_needed = CASE WHEN ${hasEquipment} THEN ${JSON.stringify(incomingEquipment)}::jsonb ELSE COALESCE(equipment_needed, '[]'::jsonb) END,
          resources = CASE WHEN ${hasResources} THEN ${JSON.stringify(incomingResources)}::jsonb ELSE COALESCE(resources, '[]'::jsonb) END
        WHERE id = ${courseId};
      `;
    } catch {
      try {
        await sql`ALTER TABLE courses ADD COLUMN IF NOT EXISTS learning_outcomes JSONB DEFAULT '[]'::jsonb;`;
        await sql`ALTER TABLE courses ADD COLUMN IF NOT EXISTS prerequisites JSONB DEFAULT '[]'::jsonb;`;
        await sql`ALTER TABLE courses ADD COLUMN IF NOT EXISTS equipment_needed JSONB DEFAULT '[]'::jsonb;`;
        await sql`ALTER TABLE courses ADD COLUMN IF NOT EXISTS resources JSONB DEFAULT '[]'::jsonb;`;
        await sql`
          UPDATE courses SET
            learning_outcomes = CASE WHEN ${hasOutcomes} THEN ${JSON.stringify(incomingOutcomes)}::jsonb ELSE COALESCE(learning_outcomes, '[]'::jsonb) END,
            prerequisites = CASE WHEN ${hasPrereqs} THEN ${JSON.stringify(incomingPrereqs)}::jsonb ELSE COALESCE(prerequisites, '[]'::jsonb) END,
            equipment_needed = CASE WHEN ${hasEquipment} THEN ${JSON.stringify(incomingEquipment)}::jsonb ELSE COALESCE(equipment_needed, '[]'::jsonb) END,
            resources = CASE WHEN ${hasResources} THEN ${JSON.stringify(incomingResources)}::jsonb ELSE COALESCE(resources, '[]'::jsonb) END
          WHERE id = ${courseId};
        `;
      } catch (colErr) {
        console.warn('Postgres outcome/resource columns skipped:', colErr);
      }
    }
  }

  // Snapshot existing Drive file IDs for this course so replaced/removed videos are deleted ONLY on Save Changes
  const existingLessonDriveMap = new Map<string, string>();
  try {
    const existingLesRows = await sql`SELECT id, drive_file_id FROM lessons WHERE course_id = ${courseId} AND drive_file_id IS NOT NULL;`;
    for (const r of existingLesRows) {
      if (r.drive_file_id) existingLessonDriveMap.set(r.id, r.drive_file_id);
    }
  } catch { }
  const driveIdsToDelete: string[] = Array.isArray(data.driveIdsToDelete)
    ? data.driveIdsToDelete.filter((id: any) => typeof id === 'string' && id.trim() !== '')
    : [];

  // Upsert modules & lessons and clean up removed ones
  const validModIds: string[] = [];
  for (let mIdx = 0; mIdx < incomingModules.length; mIdx++) {
    const mod = incomingModules[mIdx];
    const modId = mod.id || `mod-${courseId}-${mIdx + 1}`;
    validModIds.push(modId);
    const modTitle = mod.title || `Module ${mIdx + 1}`;
    const modDesc = mod.description || '';
    const modOrder = Number(mod.order || mod.order_num || mIdx + 1);

    await sql`
      INSERT INTO modules (id, course_id, title, description, order_num)
      VALUES (${modId}, ${courseId}, ${modTitle}, ${modDesc}, ${modOrder})
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        order_num = EXCLUDED.order_num;
    `;

    const incomingLessons = Array.isArray(mod.lessons) ? mod.lessons : [];
    const validLesIds: string[] = [];
    for (let lIdx = 0; lIdx < incomingLessons.length; lIdx++) {
      const les = incomingLessons[lIdx];
      const lesId = les.id || `les-${modId}-${lIdx + 1}`;
      validLesIds.push(lesId);
      const lesTitle = les.title || `Lesson ${lIdx + 1}`;
      const lesDesc = les.description || '';
      const lesVideo = les.videoReference || les.video_reference || '';
      const lesDuration = les.duration || '15:00';
      const lesIsPreview = Boolean(les.isPreview ?? les.is_preview);
      const lesOrder = Number(les.order || les.order_num || lIdx + 1);
      const lesDriveFileId = les.driveFileId || les.drive_file_id || null;
      const lesVideoFilename = les.videoFilename || les.video_filename || null;
      const lesVideoSize = les.videoSize || les.video_size ? Number(les.videoSize || les.video_size) : null;
      const lesYoutubeId = les.youtubeVideoId || les.youtube_video_id || null;
      const isYoutubeRef =
        (typeof lesVideo === 'string' && lesVideo.includes('youtube.com/embed/')) ||
        les.videoProvider === 'youtube' ||
        Boolean(lesYoutubeId);

      const isStreamRef = typeof lesVideo === 'string' && lesVideo.startsWith('/api/videos/stream/');
      const effectiveDriveId = isStreamRef ? lesDriveFileId : null;
      const effectiveProvider = isYoutubeRef ? 'youtube' : isStreamRef ? 'google_drive' : (les.videoProvider || 'google_drive');
      const effectiveYoutubeId = isYoutubeRef ? lesYoutubeId : null;
      const effectiveYoutubePrivacy = isYoutubeRef ? (les.youtubePrivacyStatus || les.youtube_privacy_status || 'unlisted') : null;
      const effectiveYoutubeProcessing = isYoutubeRef ? (les.youtubeProcessingStatus || les.youtube_processing_status || 'processing') : null;
      const effectiveVideoStatus = isYoutubeRef ? (les.videoStatus || les.video_status || 'processing') : (isStreamRef ? 'ready' : null);
      const effectiveFilename = (isStreamRef || isYoutubeRef) ? lesVideoFilename : null;
      const effectiveSize = (isStreamRef || isYoutubeRef) ? lesVideoSize : null;

      const prevDriveId = existingLessonDriveMap.get(lesId);
      if (prevDriveId) {
        if (!isStreamRef) {
          driveIdsToDelete.push(prevDriveId);
        } else if (effectiveDriveId && effectiveDriveId !== prevDriveId) {
          driveIdsToDelete.push(prevDriveId);
        }
      }

      await sql`
        INSERT INTO lessons (
          id, module_id, course_id, title, description, video_reference, duration, is_preview, status, order_num,
          drive_file_id, video_filename, video_size,
          video_provider, youtube_video_id, youtube_privacy_status, youtube_processing_status, video_status, uploaded_at, updated_at
        )
        VALUES (
          ${lesId}, ${modId}, ${courseId}, ${lesTitle}, ${lesDesc}, ${lesVideo}, ${lesDuration}, ${lesIsPreview}, 'published', ${lesOrder},
          ${effectiveDriveId}, ${effectiveFilename}, ${effectiveSize},
          ${effectiveProvider}, ${effectiveYoutubeId}, ${effectiveYoutubePrivacy}, ${effectiveYoutubeProcessing}, ${effectiveVideoStatus},
          ${isYoutubeRef ? new Date().toISOString() : null}, NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          description = EXCLUDED.description,
          video_reference = EXCLUDED.video_reference,
          duration = EXCLUDED.duration,
          is_preview = EXCLUDED.is_preview,
          order_num = EXCLUDED.order_num,
          video_provider = EXCLUDED.video_provider,
          youtube_video_id = EXCLUDED.youtube_video_id,
          youtube_privacy_status = EXCLUDED.youtube_privacy_status,
          youtube_processing_status = EXCLUDED.youtube_processing_status,
          video_status = EXCLUDED.video_status,
          updated_at = NOW(),
          drive_file_id = CASE
            WHEN EXCLUDED.video_reference LIKE '/api/videos/stream/%' THEN COALESCE(EXCLUDED.drive_file_id, lessons.drive_file_id)
            ELSE NULL
          END,
          video_filename = CASE
            WHEN EXCLUDED.video_reference LIKE '/api/videos/stream/%' OR EXCLUDED.video_provider = 'youtube' THEN COALESCE(EXCLUDED.video_filename, lessons.video_filename)
            ELSE NULL
          END,
          video_size = CASE
            WHEN EXCLUDED.video_reference LIKE '/api/videos/stream/%' OR EXCLUDED.video_provider = 'youtube' THEN COALESCE(EXCLUDED.video_size, lessons.video_size)
            ELSE NULL
          END;
      `;
    }

    if (validLesIds.length > 0) {
      await sql`DELETE FROM lessons WHERE module_id = ${modId} AND NOT (id = ANY(${validLesIds}));`;
    } else {
      await sql`DELETE FROM lessons WHERE module_id = ${modId};`;
    }
  }

  // Remove any deleted modules for this course
  if (validModIds.length > 0) {
    await sql`DELETE FROM modules WHERE course_id = ${courseId} AND NOT (id = ANY(${validModIds}));`;
  }

  // Ensure counts are 100% accurate in courses table
  await sql`
    UPDATE courses SET
      modules_count = ${modulesCount},
      lessons_count = ${lessonsCount},
      updated_at = NOW()
    WHERE id = ${courseId};
  `;

  // Delete previous Google Drive videos that were replaced or removed now that Save Changes succeeded
  const activeDriveIds = new Set<string>();
  for (const mod of incomingModules) {
    for (const les of (Array.isArray(mod.lessons) ? mod.lessons : [])) {
      const id = les.driveFileId || les.drive_file_id;
      if (id) activeDriveIds.add(id);
    }
  }
  const uniqueDriveDeletes = Array.from(new Set(driveIdsToDelete)).filter((id) => !activeDriveIds.has(id));
  for (const oldDriveId of uniqueDriveDeletes) {
    await deleteDriveFileById(oldDriveId);
  }

  res.statusCode = 200;
  res.end(JSON.stringify({
    success: true,
    message: 'Course saved successfully in database.',
    course: {
      id: courseId,
      title,
      slug,
      price,
      status
    }
  }));
}

async function handleAdminToggleCoursePublish(courseId: string, req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return;
  }
  if (session.role !== 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
    return;
  }

  const sql = getDb();
  const rows = await sql`
    UPDATE courses
    SET status = CASE WHEN status = 'published' THEN 'draft' ELSE 'published' END,
        updated_at = NOW()
    WHERE id = ${courseId}
    RETURNING id, title, status;
  `;

  if (rows.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Course not found.' }));
    return;
  }

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, course: rows[0] }));
}

async function requireAdminSession(req: IncomingMessage, res: ServerResponse): Promise<AuthenticatedSession | null> {
  const session = await getAuthenticatedUser(req);
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: 'Unauthorized: Authentication required.' }));
    return null;
  }
  if (session.role !== 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Forbidden: Admin access required.' }));
    return null;
  }
  return session;
}

async function deleteCourseAndDependencies(sql: any, courseId: string): Promise<boolean> {
  await sql`DELETE FROM lesson_progress WHERE course_id = ${courseId};`;
  await sql`DELETE FROM lessons WHERE course_id = ${courseId};`;
  await sql`DELETE FROM modules WHERE course_id = ${courseId};`;
  await sql`DELETE FROM reviews WHERE course_id = ${courseId};`;
  await sql`DELETE FROM enrollments WHERE course_id = ${courseId};`;
  await sql`UPDATE order_items SET course_id = NULL WHERE course_id = ${courseId};`;
  await sql`UPDATE orders SET course_id = NULL WHERE course_id = ${courseId};`;
  const deleted = await sql`DELETE FROM courses WHERE id = ${courseId} RETURNING id;`;
  return deleted.length > 0;
}

async function handleAdminDeleteCourse(courseId: string, req: IncomingMessage, res: ServerResponse) {
  const session = await requireAdminSession(req, res);
  if (!session) return;

  const sql = getDb();
  const removed = await deleteCourseAndDependencies(sql, courseId);

  if (!removed) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Course not found.' }));
    return;
  }

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, message: 'Course deleted successfully.' }));
}

async function handleListCategories(res: ServerResponse) {
  const sql = getDb();
  const rows = await sql`
    SELECT c.id, c.name, c.slug, c.description, c.image,
           COALESCE(c.status, 'active') as status,
           c.created_at, c.updated_at,
           COUNT(co.id) FILTER (WHERE co.status = 'published')::int as course_count
    FROM categories c
    LEFT JOIN courses co ON co.category_id = c.id
    WHERE COALESCE(c.status, 'active') != 'inactive'
    GROUP BY c.id
    ORDER BY c.created_at ASC, c.id ASC;
  `;

  const categories = rows.map((r: any) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description || '',
    image: r.image || '/images/hero-cake.png',
    status: r.status || 'active',
    courseCount: Number(r.course_count || 0),
    createdAt: r.created_at,
    updatedAt: r.updated_at
  }));

  res.statusCode = 200;
  res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=600');
  res.setHeader('CDN-Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
  res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
  res.end(JSON.stringify({ categories }));
}

async function handleAdminListCategories(req: IncomingMessage, res: ServerResponse) {
  const session = await requireAdminSession(req, res);
  if (!session) return;

  const sql = getDb();
  const rows = await sql`
    SELECT c.id, c.name, c.slug, c.description, c.image,
           COALESCE(c.status, 'active') as status,
           c.created_at, c.updated_at,
           COUNT(co.id)::int as course_count
    FROM categories c
    LEFT JOIN courses co ON co.category_id = c.id
    GROUP BY c.id
    ORDER BY c.created_at ASC, c.id ASC;
  `;

  const categories = rows.map((r: any) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description || '',
    image: r.image || '/images/hero-cake.png',
    status: r.status || 'active',
    courseCount: Number(r.course_count || 0),
    createdAt: r.created_at,
    updatedAt: r.updated_at
  }));

  res.statusCode = 200;
  res.end(JSON.stringify({ categories }));
}

async function handleAdminSaveCategory(targetId: string | null, req: IncomingMessage, res: ServerResponse) {
  const session = await requireAdminSession(req, res);
  if (!session) return;

  const data = await readJsonBody(req);
  const name = String(data.name || '').trim();
  if (!name) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Course category name is required.' }));
    return;
  }

  const slug = String(data.slug || name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || `category-${Date.now()}`;
  const description = String(data.description || '').trim();
  const image = String(data.image || '').trim() || '/images/hero-cake.png';
  const status = data.status === 'inactive' ? 'inactive' : 'active';
  const categoryId = targetId || String(data.id || `cat-${Date.now()}`);

  const sql = getDb();
  const saved = await sql`
    INSERT INTO categories (id, name, slug, description, image, status, course_count, created_at, updated_at)
    VALUES (${categoryId}, ${name}, ${slug}, ${description}, ${image}, ${status}, 0, NOW(), NOW())
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      slug = EXCLUDED.slug,
      description = EXCLUDED.description,
      image = EXCLUDED.image,
      status = EXCLUDED.status,
      updated_at = NOW()
    RETURNING *;
  `;

  // Keep denormalized category_name on courses in sync when editing a category
  await sql`
    UPDATE courses SET category_name = ${name}, updated_at = NOW()
    WHERE category_id = ${categoryId};
  `;

  const cntRows = await sql`SELECT COUNT(*)::int as cnt FROM courses WHERE category_id = ${categoryId};`;
  const row = saved[0];

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      success: true,
      category: {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description || '',
        image: row.image || '/images/hero-cake.png',
        status: row.status || 'active',
        courseCount: Number(cntRows[0]?.cnt || 0),
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }
    })
  );
}

async function handleAdminDeleteCategory(categoryId: string, req: IncomingMessage, res: ServerResponse) {
  const session = await requireAdminSession(req, res);
  if (!session) return;

  const sql = getDb();
  const coursesInCat = await sql`SELECT id FROM courses WHERE category_id = ${categoryId};`;

  let deletedCoursesCount = 0;
  for (const c of coursesInCat) {
    const removed = await deleteCourseAndDependencies(sql, c.id);
    if (removed) deletedCoursesCount += 1;
  }

  const deletedCat = await sql`DELETE FROM categories WHERE id = ${categoryId} RETURNING id;`;
  if (deletedCat.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Course category not found.' }));
    return;
  }

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      success: true,
      deletedCoursesCount,
      message: `Deleted category and ${deletedCoursesCount} associated course(s).`
    })
  );
}

async function handleAdminDeleteOrder(orderIdOrNumber: string, req: IncomingMessage, res: ServerResponse) {
  const session = await requireAdminSession(req, res);
  if (!session) return;

  const sql = getDb();
  const rows = await sql`
    SELECT id FROM orders
    WHERE (id = ${orderIdOrNumber} OR order_number = ${orderIdOrNumber})
      AND COALESCE(order_type, 'COURSE') = 'COURSE';
  `;

  if (rows.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Course purchase request not found.' }));
    return;
  }

  const targetOrderId = rows[0].id;
  await sql`DELETE FROM enrollments WHERE order_id = ${targetOrderId};`;
  await sql`UPDATE admin_audit_logs SET order_id = NULL WHERE order_id = ${targetOrderId};`;
  await sql`DELETE FROM orders WHERE id = ${targetOrderId};`;

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, message: 'Course purchase request deleted permanently.' }));
}

async function handleAdminDeleteUser(targetUserId: string, req: IncomingMessage, res: ServerResponse) {
  const session = await requireAdminSession(req, res);
  if (!session) return;

  if (targetUserId === session.userId) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'You cannot delete the currently signed-in administrator account.' }));
    return;
  }

  const sql = getDb();
  const targetRows = await sql`SELECT id, role FROM users WHERE id = ${targetUserId};`;
  if (targetRows.length === 0) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Customer account not found.' }));
    return;
  }
  if (String(targetRows[0].role).toUpperCase() === 'ADMIN') {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: 'Administrator accounts cannot be deleted from CRM.' }));
    return;
  }

  // Evict cached session entries for this user
  for (const [token, entry] of sessionCache.entries()) {
    if (entry.session.userId === targetUserId) {
      sessionCache.delete(token);
    }
  }

  // Clear optional admin audit/approver references on other records before cascade deleting the user
  await sql`UPDATE orders SET approved_by = NULL WHERE approved_by = ${targetUserId};`;
  await sql`UPDATE orders SET cod_collected_by = NULL WHERE cod_collected_by = ${targetUserId};`;
  await sql`UPDATE payments SET confirmed_by = NULL WHERE confirmed_by = ${targetUserId};`;
  await sql`UPDATE order_status_history SET changed_by = NULL WHERE changed_by = ${targetUserId};`;

  await sql`DELETE FROM users WHERE id = ${targetUserId};`;

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, message: 'Customer account deleted permanently.' }));
}

// -------------------------------------------------------------
// Existing Neon Infrastructure Handlers
// -------------------------------------------------------------

async function handleStatus(res: ServerResponse) {
  const startTime = Date.now();
  let dbOk = false;
  let dbInfo: any = {};
  let storageOk = false;
  let storageInfo: any = {};

  try {
    const sql = getDb();
    const rows = await sql`SELECT version(), current_database(), current_user;`;
    dbOk = true;
    dbInfo = {
      connected: true,
      name: rows[0]?.current_database || 'neondb',
      user: rows[0]?.current_user || 'neondb_owner',
      version: rows[0]?.version || '',
      latencyMs: Date.now() - startTime
    };
  } catch (err: any) {
    dbInfo = {
      connected: false,
      error: err.message
    };
  }

  try {
    const s3 = getS3();
    const bucket = 'assets';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const list = await s3.send(new ListObjectsV2Command({ Bucket: bucket, MaxKeys: 10 }), { abortSignal: controller.signal });
    clearTimeout(timer);
    storageOk = true;
    storageInfo = {
      connected: true,
      bucket,
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      region: process.env.AWS_REGION || 'us-east-2',
      assetCount: list.KeyCount || 0
    };
  } catch (err: any) {
    storageInfo = {
      connected: false,
      bucket: 'assets',
      error: err.message
    };
  }

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      connected: dbOk && storageOk,
      branch: process.env.NEON_BRANCH || 'production',
      database: dbInfo,
      objectStorage: storageInfo
    })
  );
}

async function handleQuery(req: IncomingMessage, res: ServerResponse) {
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', async () => {
    try {
      const data = JSON.parse(body || '{}');
      if (!data.query) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Missing query in request body' }));
        return;
      }

      const sql = getDb();
      const rows = await sql.query(data.query, data.params || []);
      res.statusCode = 200;
      res.end(JSON.stringify({ rows }));
    } catch (err: any) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: err.message }));
    }
  });
}

async function handleListStorage(urlStr: string, res: ServerResponse) {
  try {
    const s3 = getS3();
    const bucket = 'assets';
    const parsedUrl = new URL(urlStr, 'http://localhost');
    const prefix = parsedUrl.searchParams.get('prefix') || undefined;

    const list = await s3.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix
      })
    );

    const assets = (list.Contents || []).map(item => ({
      key: item.Key,
      size: item.Size,
      lastModified: item.LastModified?.toISOString(),
      url: `${process.env.AWS_ENDPOINT_URL_S3}/${bucket}/${item.Key}`
    }));

    res.statusCode = 200;
    res.end(JSON.stringify({ assets }));
  } catch (err: any) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: err.message }));
  }
}

async function handleUpload(req: IncomingMessage, res: ServerResponse) {
  const chunks: Buffer[] = [];
  req.on('data', chunk => chunks.push(Buffer.from(chunk)));
  req.on('end', async () => {
    try {
      const s3 = getS3();
      const bucket = 'assets';
      const buffer = Buffer.concat(chunks);
      const filename = `asset-${Date.now()}.bin`;
      const key = `uploads/${filename}`;

      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: buffer,
          ContentType: (req.headers['content-type'] as string) || 'application/octet-stream'
        })
      );

      try {
        const sql = getDb();
        await sql`
          INSERT INTO media_assets (key, bucket, content_type, size_bytes, url)
          VALUES (
            ${key},
            ${bucket},
            ${req.headers['content-type'] || 'application/octet-stream'},
            ${buffer.length},
            ${`${process.env.AWS_ENDPOINT_URL_S3}/${bucket}/${key}`}
          );
        `;
      } catch (dbErr) {
        console.warn('Could not record asset in Postgres:', dbErr);
      }

      res.statusCode = 200;
      res.end(
        JSON.stringify({
          success: true,
          key,
          size: buffer.length,
          url: `${process.env.AWS_ENDPOINT_URL_S3}/${bucket}/${key}`
        })
      );
    } catch (err: any) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: err.message }));
    }
  });
}

async function handleAdminSetOneRupeePricing(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session || session.role !== 'ADMIN') {
    res.statusCode = session ? 403 : 401;
    res.end(JSON.stringify({ error: 'Admin access required.' }));
    return;
  }

  const sql = getDb();
  await sql`UPDATE courses SET price = 1, updated_at = NOW();`;
  await sql`UPDATE products SET base_price = 1, updated_at = NOW();`;
  await sql`UPDATE product_variants SET price_adjustment = 0, updated_at = NOW();`;
  await sql`
    INSERT INTO settings (id, standard_shipping_fee, free_shipping_threshold, updated_at)
    VALUES ('default', 0, 1, NOW())
    ON CONFLICT (id) DO UPDATE SET
      standard_shipping_fee = 0,
      free_shipping_threshold = 1,
      updated_at = NOW();
  `;

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      success: true,
      message: 'All courses, products, variants, and standard shipping updated to ₹1 / Free.'
    })
  );
}

async function handleAdminPayments(req: IncomingMessage, res: ServerResponse) {
  const session = await getAuthenticatedUser(req);
  if (!session || session.role !== 'ADMIN') {
    res.statusCode = session ? 403 : 401;
    res.end(JSON.stringify({ error: 'Admin access required.' }));
    return;
  }

  const sql = getDb();
  const rows = await sql`
    SELECT
      o.id as order_id,
      o.order_number,
      COALESCE(o.order_type, 'COURSE') as order_type,
      o.status as order_status,
      COALESCE(o.total_amount, o.amount, 0) as amount,
      COALESCE(o.payment_method, p.payment_method, 'RAZORPAY') as payment_method,
      COALESCE(p.status, CASE WHEN o.cod_collected = true THEN 'PAID' ELSE 'PENDING' END) as payment_status,
      p.id as payment_id,
      p.confirmed_at,
      o.created_at,
      COALESCE(NULLIF(o.customer_name, ''), u.name, 'Guest Customer') as customer_name,
      COALESCE(NULLIF(o.customer_email, ''), u.email, '') as customer_email,
      COALESCE(NULLIF(o.customer_phone, ''), '') as customer_phone,
      o.shipping_address,
      o.hamper_details,
      o.course_title,
      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'name', COALESCE(oi.product_name_snapshot, oi.course_name_snapshot, 'Item'),
              'variant', oi.variant_label_snapshot,
              'quantity', COALESCE(oi.quantity, 1),
              'lineTotal', COALESCE(oi.line_total, oi.price_at_purchase, 0)
            )
          )
          FROM order_items oi
          WHERE oi.order_id = o.id
        ),
        '[]'::json
      ) as items
    FROM orders o
    LEFT JOIN payments p ON p.order_id = o.id
    LEFT JOIN users u ON u.id = o.user_id
    ORDER BY o.created_at DESC
    LIMIT 250;
  `;

  res.statusCode = 200;
  res.end(JSON.stringify({ success: true, payments: rows }));
}
