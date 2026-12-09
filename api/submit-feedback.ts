import crypto from 'node:crypto';
import { google } from 'googleapis';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const SHEET_HEADERS = [
  'Submission ID',
  'Submission Timestamp',
  'Employee Name',
  'Employee ID',
  'Department',
  'Usefulness Rating',
  'Overall Event Rating',
  'Understanding of Vendataa',
  'Recommendation',
  'Key Takeaway',
  'Suggestions / Feedback',
] as const;

const ALLOWED_USEFULNESS = new Set([
  'Extremely Useful',
  'Very Useful',
  'Moderately Useful',
  'Slightly Useful',
  'Not Useful',
]);

const ALLOWED_OVERALL_RATING = new Set([
  'Excellent',
  'Very Good',
  'Good',
  'Average',
  'Needs Improvement',
]);

const ALLOWED_UNDERSTANDING = new Set([
  'Yes, significantly',
  'Yes, to some extent',
  'No, not much',
  'Not at all',
]);

const ALLOWED_RECOMMENDATION = new Set([
  'Definitely Yes',
  'Yes',
  'Maybe',
  'No',
]);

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
  const trimmed = value.trim();
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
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
    usefulnessRating: string;
    overallEventRating: string;
    understandingOfVendataa: string;
    recommendation: string;
    keyTakeaway: string;
    suggestionsFeedback: string;
    idempotencyKey: string;
  };
} {
  const fieldErrors: Record<string, string> = {};

  const employeeName = getStringField(body, 'employeeName');
  const employeeId = getStringField(body, 'employeeId');
  const department = getStringField(body, 'department');
  const usefulnessRating = getStringField(body, 'usefulnessRating');
  const overallEventRating = getStringField(body, 'overallEventRating');
  const understandingOfVendataa = getStringField(body, 'understandingOfVendataa');
  const recommendation = getStringField(body, 'recommendation');
  const keyTakeaway = getStringField(body, 'keyTakeaway').slice(0, 2000);
  const suggestionsFeedback = getStringField(body, 'suggestionsFeedback').slice(
    0,
    2000,
  );
  const idempotencyKey = getStringField(body, 'idempotencyKey').slice(0, 128);

  if (employeeName.length < 2 || employeeName.length > 150) {
    fieldErrors.employeeName = 'Please enter a valid Employee Name.';
  }

  if (employeeId.length < 1 || employeeId.length > 60) {
    fieldErrors.employeeId = 'Please enter a valid Employee ID.';
  }

  if (department.length < 1 || department.length > 120) {
    fieldErrors.department = 'Please select your Department.';
  }

  if (!ALLOWED_USEFULNESS.has(usefulnessRating)) {
    fieldErrors.usefulnessRating = 'Please select a valid usefulness rating.';
  }

  if (!ALLOWED_OVERALL_RATING.has(overallEventRating)) {
    fieldErrors.overallEventRating = 'Please select a valid overall event rating.';
  }

  if (!ALLOWED_UNDERSTANDING.has(understandingOfVendataa)) {
    fieldErrors.understandingOfVendataa =
      'Please select a valid understanding option.';
  }

  if (!ALLOWED_RECOMMENDATION.has(recommendation)) {
    fieldErrors.recommendation = 'Please select a valid recommendation option.';
  }

  return {
    fieldErrors,
    cleaned: {
      employeeName,
      employeeId,
      department,
      usefulnessRating,
      overallEventRating,
      understandingOfVendataa,
      recommendation,
      keyTakeaway,
      suggestionsFeedback,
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
  const configuredTab = process.env.GOOGLE_SHEET_NAME?.trim() || 'Responses';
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

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      success: false,
      error: 'Method not allowed.',
    });
  }

  try {
    const rawBody =
      typeof req.body === 'string'
        ? (JSON.parse(req.body) as Record<string, unknown>)
        : (req.body as Record<string, unknown> | undefined);

    if (!rawBody || typeof rawBody !== 'object') {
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
      cleaned.usefulnessRating,
      cleaned.overallEventRating,
      cleaned.understandingOfVendataa,
      cleaned.recommendation,
      sanitizeSheetCell(cleaned.keyTakeaway),
      sanitizeSheetCell(cleaned.suggestionsFeedback),
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${quoteSheetName(tabName)}!A:K`,
      valueInputOption: 'USER_ENTERED',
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
