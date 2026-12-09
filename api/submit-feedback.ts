import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { google } from 'googleapis';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
}

interface ApiResponse extends ServerResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => ApiResponse;
}

const SHEET_HEADERS = [
  'Submission ID',
  'Submission Timestamp',
  'Employee Name',
  'Employee ID',
  'Department',
  'How useful was the training? (1-5)',
  'How confident are you now in pitching Arruyir by DAC? (1-5)',
  'Most Useful Takeaway',
  'Topic Needing More Clarity',
  'Expected Customer Questions / Objections',
  'Queries',
] as const;

const DEFAULT_ALLOWED_DEPARTMENTS = [
  'SALES',
  'PRE SALES',
  'NRI SALES',
  'CP SALES',
  'MARKETING',
  'DESIGN',
  'LEAD AUDIT',
  'PRODUCT',
] as const;

const ALLOWED_RATINGS = new Set(['1', '2', '3', '4', '5']);
const MAX_PAYLOAD_BYTES = 16 * 1024; // 16 KB
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 15;

interface SubmissionReceipt {
  submissionId: string;
  submissionTimestamp: string;
  formattedTimestamp: string;
  employeeName: string;
  employeeId: string;
  department: string;
}

// Bounded in-memory idempotency cache to guard against duplicate retries
const recentSubmissions = new Map<string, SubmissionReceipt>();
const MAX_CACHE_SIZE = 500;

// Bounded per-IP sliding-window rate limiter
const ipRequestTimestamps = new Map<string, number[]>();
const MAX_RATE_LIMIT_ENTRIES = 1000;

function getAllowedDepartments(): Set<string> {
  const envDepartments = process.env.VITE_DEPARTMENTS;
  if (typeof envDepartments === 'string' && envDepartments.trim().length > 0) {
    const parsed = envDepartments
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    if (parsed.length > 0) {
      return new Set(parsed);
    }
  }
  return new Set(DEFAULT_ALLOWED_DEPARTMENTS);
}

function getClientIp(req: ApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim().length > 0) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const existing = ipRequestTimestamps.get(ip) ?? [];
  const recent = existing.filter((ts) => ts > windowStart);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequestTimestamps.set(ip, recent);
    return true;
  }

  recent.push(now);
  if (ipRequestTimestamps.size >= MAX_RATE_LIMIT_ENTRIES && !ipRequestTimestamps.has(ip)) {
    const oldestIp = ipRequestTimestamps.keys().next().value;
    if (oldestIp) {
      ipRequestTimestamps.delete(oldestIp);
    }
  }
  ipRequestTimestamps.set(ip, recent);
  return false;
}

function isOriginAllowed(req: ApiRequest): boolean {
  const originHeader = req.headers.origin;
  if (!originHeader || typeof originHeader !== 'string') {
    return true;
  }

  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  if (!hostHeader || typeof hostHeader !== 'string') {
    return false;
  }

  try {
    const originUrl = new URL(originHeader);
    const expectedHost = hostHeader.split(',')[0].trim().toLowerCase();
    return originUrl.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

function rememberSubmission(key: string, receipt: SubmissionReceipt): void {
  if (recentSubmissions.size >= MAX_CACHE_SIZE) {
    const oldestKey = recentSubmissions.keys().next().value;
    if (oldestKey) {
      recentSubmissions.delete(oldestKey);
    }
  }
  recentSubmissions.set(key, receipt);
}

function sanitizeSheetCell(value: string): string {
  // Strip non-printable ASCII control chars (except newlines/tabs)
  const cleaned = value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim();
  // Neutralize spreadsheet formula triggers (defense-in-depth alongside RAW mode)
  if (/^[=+\-@\t\r]/.test(cleaned)) {
    return `'${cleaned}`;
  }
  return cleaned;
}

function generateSubmissionId(date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `DAC-VSL-${yyyy}${mm}${dd}-${randomPart}`;
}

function formatTimestampIST(date: Date): string {
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);

  return `${formatted} IST`;
}

function getStringField(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === 'string' ? value.trim() : '';
}

function validatePayload(body: Record<string, unknown>): {
  fieldErrors: Record<string, string>;
  cleaned: {
    employeeName: string;
    employeeId: string;
    department: string;
    trainingUsefulness: string;
    pitchConfidence: string;
    mostUsefulTakeaway: string;
    topicNeedingClarity: string;
    customerObjections: string;
    queries: string;
    idempotencyKey: string;
  };
} {
  const fieldErrors: Record<string, string> = {};
  const allowedDepartments = getAllowedDepartments();

  const employeeName = getStringField(body, 'employeeName');
  const employeeId = getStringField(body, 'employeeId');
  const department = getStringField(body, 'department');
  const trainingUsefulness = getStringField(body, 'trainingUsefulness');
  const pitchConfidence = getStringField(body, 'pitchConfidence');
  const mostUsefulTakeaway = getStringField(body, 'mostUsefulTakeaway').slice(
    0,
    1500,
  );
  const topicNeedingClarity = getStringField(body, 'topicNeedingClarity').slice(
    0,
    1500,
  );
  const customerObjections = getStringField(body, 'customerObjections').slice(
    0,
    2000,
  );
  const queries = getStringField(body, 'queries').slice(0, 2000);
  const idempotencyKey = getStringField(body, 'idempotencyKey').slice(0, 128);

  if (employeeName.length < 2 || employeeName.length > 150) {
    fieldErrors.employeeName = 'Please enter a valid Employee Name.';
  }

  if (employeeId.length < 1 || employeeId.length > 60) {
    fieldErrors.employeeId = 'Please enter a valid Employee ID.';
  }

  if (!allowedDepartments.has(department)) {
    fieldErrors.department = 'Please select a valid Department.';
  }

  if (!ALLOWED_RATINGS.has(trainingUsefulness)) {
    fieldErrors.trainingUsefulness = 'Please select a rating from 1 to 5.';
  }

  if (!ALLOWED_RATINGS.has(pitchConfidence)) {
    fieldErrors.pitchConfidence = 'Please select a rating from 1 to 5.';
  }

  return {
    fieldErrors,
    cleaned: {
      employeeName,
      employeeId,
      department,
      trainingUsefulness,
      pitchConfidence,
      mostUsefulTakeaway,
      topicNeedingClarity,
      customerObjections,
      queries,
      idempotencyKey,
    },
  };
}

function getGoogleSheetsClient() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const rawPrivateKey = process.env.GOOGLE_PRIVATE_KEY;
  const spreadsheetId = process.env.GOOGLE_SHEET_ID?.trim();

  if (!email || !rawPrivateKey || !spreadsheetId) {
    throw new Error(
      'Google Sheets integration is not configured. Please set GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, and GOOGLE_SHEET_ID in environment variables.',
    );
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, '\n');

  const auth = new google.auth.JWT({
    email,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const sheets = google.sheets({ version: 'v4', auth });
  return { sheets, spreadsheetId };
}

async function resolveSheetTabName(
  sheets: ReturnType<typeof google.sheets>,
  spreadsheetId: string,
): Promise<string> {
  const configuredTab = process.env.GOOGLE_SHEET_NAME?.trim() || 'Sheet1';
  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: 'sheets.properties.title',
  });

  const titles =
    meta.data.sheets
      ?.map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t)) ?? [];

  if (titles.includes(configuredTab)) {
    return configuredTab;
  }

  if (titles.length > 0) {
    return titles[0];
  }

  return configuredTab;
}

function quoteSheetName(name: string): string {
  return `'${name.replace(/'/g, "''")}'`;
}

async function ensureHeadersExist(
  sheets: ReturnType<typeof google.sheets>,
  spreadsheetId: string,
  tabName: string,
): Promise<void> {
  const range = `${quoteSheetName(tabName)}!A1:K1`;
  const existing = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range,
  });

  const firstRow = existing.data.values?.[0];
  if (!firstRow || firstRow.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range,
      valueInputOption: 'RAW',
      requestBody: {
        values: [[...SHEET_HEADERS]],
      },
    });
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      success: false,
      error: 'Method not allowed.',
    });
  }

  if (!isOriginAllowed(req)) {
    return res.status(403).json({
      success: false,
      error: 'Cross-origin requests are not permitted.',
    });
  }

  const contentType = req.headers['content-type'] || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return res.status(415).json({
      success: false,
      error: 'Content-Type must be application/json.',
    });
  }

  const contentLengthHeader = req.headers['content-length'];
  if (contentLengthHeader && Number(contentLengthHeader) > MAX_PAYLOAD_BYTES) {
    return res.status(413).json({
      success: false,
      error: 'Request payload is too large.',
    });
  }

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({
      success: false,
      error: 'Too many submissions from this device. Please wait a minute and try again.',
    });
  }

  try {
    let rawBody: Record<string, unknown> | undefined;
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_PAYLOAD_BYTES) {
        return res.status(413).json({
          success: false,
          error: 'Request payload is too large.',
        });
      }
      rawBody = JSON.parse(req.body) as Record<string, unknown>;
    } else if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
      const serializedSize = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
      if (serializedSize > MAX_PAYLOAD_BYTES) {
        return res.status(413).json({
          success: false,
          error: 'Request payload is too large.',
        });
      }
      rawBody = req.body as Record<string, unknown>;
    }

    if (!rawBody) {
      return res.status(400).json({
        success: false,
        error: 'Invalid request payload.',
      });
    }

    const { fieldErrors, cleaned } = validatePayload(rawBody);

    if (Object.keys(fieldErrors).length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Please complete all mandatory fields with valid values.',
        fieldErrors,
      });
    }

    if (cleaned.idempotencyKey && recentSubmissions.has(cleaned.idempotencyKey)) {
      const existingReceipt = recentSubmissions.get(cleaned.idempotencyKey)!;
      return res.status(200).json({
        success: true,
        message:
          'Thank you for sharing your feedback! Your response has been successfully recorded.',
        data: existingReceipt,
      });
    }

    const now = new Date();
    const submissionId = generateSubmissionId(now);
    const submissionTimestamp = now.toISOString();
    const formattedTimestamp = formatTimestampIST(now);

    const { sheets, spreadsheetId } = getGoogleSheetsClient();
    const tabName = await resolveSheetTabName(sheets, spreadsheetId);
    await ensureHeadersExist(sheets, spreadsheetId, tabName);

    const row = [
      submissionId,
      formattedTimestamp,
      sanitizeSheetCell(cleaned.employeeName),
      sanitizeSheetCell(cleaned.employeeId),
      sanitizeSheetCell(cleaned.department),
      Number(cleaned.trainingUsefulness),
      Number(cleaned.pitchConfidence),
      sanitizeSheetCell(cleaned.mostUsefulTakeaway),
      sanitizeSheetCell(cleaned.topicNeedingClarity),
      sanitizeSheetCell(cleaned.customerObjections),
      sanitizeSheetCell(cleaned.queries),
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${quoteSheetName(tabName)}!A:K`,
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: {
        values: [row],
      },
    });

    const receipt: SubmissionReceipt = {
      submissionId,
      submissionTimestamp,
      formattedTimestamp,
      employeeName: cleaned.employeeName,
      employeeId: cleaned.employeeId,
      department: cleaned.department,
    };

    if (cleaned.idempotencyKey) {
      rememberSubmission(cleaned.idempotencyKey, receipt);
    }

    return res.status(200).json({
      success: true,
      message:
        'Thank you for sharing your feedback! Your response has been successfully recorded.',
      data: receipt,
    });
  } catch (error) {
    console.error('[submit-feedback] Error recording response:', error);

    const message =
      error instanceof Error &&
      error.message.includes('Google Sheets integration is not configured')
        ? 'Response storage is not configured yet. Please contact the administrator.'
        : 'Unable to save your feedback at the moment. Please try again shortly.';

    return res.status(500).json({
      success: false,
      error: message,
    });
  }
}
