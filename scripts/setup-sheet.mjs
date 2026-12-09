import 'dotenv/config';
import { google } from 'googleapis';

const EXPECTED_TITLE = 'DAC – Vendataa Event Feedback Responses';
const HEADERS = [
  'Submission ID',
  'Submission Timestamp',
  'Name',
  'Team',
  'How useful was the training? (1-5)',
  'How confident are you now in pitching Arruyir? (1-5)',
  'Most Useful Takeaway',
  'Topic Needing More Clarity',
  'Expected Customer Questions / Objections',
  'Queries',
];

async function setupSheet() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const rawPrivateKey = process.env.GOOGLE_PRIVATE_KEY;
  const spreadsheetId = process.env.GOOGLE_SHEET_ID?.trim();
  const preferredTab = process.env.GOOGLE_SHEET_NAME?.trim() || 'Sheet1';

  if (!email || !rawPrivateKey || !spreadsheetId) {
    console.error(
      'Missing environment variables. Please configure GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, and GOOGLE_SHEET_ID in .env',
    );
    process.exit(1);
  }

  const auth = new google.auth.JWT({
    email,
    key: rawPrivateKey.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const sheets = google.sheets({ version: 'v4', auth });

  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: 'properties.title,sheets.properties(sheetId,title)',
  });

  const currentTitle = meta.data.properties?.title || '(untitled)';
  console.log(`Connected to spreadsheet: "${currentTitle}"`);
  if (currentTitle !== EXPECTED_TITLE) {
    console.log(
      `Note: Recommended spreadsheet title is "${EXPECTED_TITLE}".`,
    );
  }

  const existingSheets = meta.data.sheets ?? [];
  let targetSheet = existingSheets.find(
    (s) => s.properties?.title === preferredTab,
  );

  if (!targetSheet) {
    targetSheet = existingSheets[0];
  }

  const tabName = targetSheet?.properties?.title || preferredTab;
  const sheetId = targetSheet?.properties?.sheetId ?? 0;

  const quoted = `'${tabName.replace(/'/g, "''")}'`;

  // Clear old Row 1 values (including any extra columns from earlier schema)
  await sheets.spreadsheets.values.clear({
    spreadsheetId,
    range: `${quoted}!A1:Z1`,
  });

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${quoted}!A1:J1`,
    valueInputOption: 'RAW',
    requestBody: {
      values: [HEADERS],
    },
  });

  // Format header row (DAC navy background, white bold text, frozen row 1)
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        {
          updateSheetProperties: {
            properties: {
              sheetId,
              gridProperties: { frozenRowCount: 1 },
            },
            fields: 'gridProperties.frozenRowCount',
          },
        },
        {
          repeatCell: {
            range: {
              sheetId,
              startRowIndex: 0,
              endRowIndex: 1,
              startColumnIndex: 0,
              endColumnIndex: HEADERS.length,
            },
            cell: {
              userEnteredFormat: {
                backgroundColor: { red: 0.075, green: 0.169, blue: 0.4 },
                textFormat: {
                  foregroundColor: { red: 1, green: 1, blue: 1 },
                  bold: true,
                },
              },
            },
            fields:
              'userEnteredFormat(backgroundColor,textFormat.foregroundColor,textFormat.bold)',
          },
        },
        {
          repeatCell: {
            range: {
              sheetId,
              startRowIndex: 0,
              endRowIndex: 1,
              startColumnIndex: HEADERS.length,
              endColumnIndex: HEADERS.length + 3,
            },
            cell: {
              userEnteredFormat: {
                backgroundColor: { red: 1, green: 1, blue: 1 },
              },
            },
            fields: 'userEnteredFormat.backgroundColor',
          },
        },
      ],
    },
  });

  console.log(
    `Header row updated and formatted on tab "${tabName}" (${HEADERS.length} columns).`,
  );
}

setupSheet().catch((error) => {
  console.error('Failed to initialize Google Sheet:', error.message || error);
  process.exit(1);
});
