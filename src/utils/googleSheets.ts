export interface ParsedSpreadsheetLink {
  spreadsheetId: string;
  gid: number | null;
}

export interface SheetCellTarget {
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetTitle: string;
  sheetId: number;
  rowNumber: number; // 1-indexed
  columnLetter: string;
  cellRange: string; // e.g. "'Sayfa1'!B2"
  displayRange: string; // e.g. "Sayfa1!B2"
  currentValue: string;
  isNewStudentRow: boolean;
  studentName: string;
  columnLabel: string; // '1'..'5'
}

export class SheetsApiError extends Error {
  code: 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'INVALID_URL' | 'API_ERROR';

  constructor(
    message: string,
    code: 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'INVALID_URL' | 'API_ERROR'
  ) {
    super(message);
    this.name = 'SheetsApiError';
    this.code = code;
  }
}

export function parseGoogleSpreadsheetUrl(url: string): ParsedSpreadsheetLink | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  const idMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) return null;

  const spreadsheetId = idMatch[1];
  const gidMatch = trimmed.match(/[?&#]gid=(\d+)/);
  const gid = gidMatch ? Number(gidMatch[1]) : null;

  return {
    spreadsheetId,
    gid: Number.isFinite(gid) ? gid : null,
  };
}

function columnIndexToLetter(index: number): string {
  let result = '';
  let n = index;
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

function normalizeTurkishText(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');
}

function formatA1SheetPrefix(sheetTitle: string): string {
  const escaped = sheetTitle.replace(/'/g, "''");
  return `'${escaped}'`;
}

interface SpreadsheetMetadataResponse {
  properties?: { title?: string };
  sheets?: Array<{
    properties?: {
      sheetId?: number;
      title?: string;
    };
  }>;
}

interface ValuesGetResponse {
  values?: string[][];
}

function mapHttpError(status: number, fallbackMessage: string): SheetsApiError {
  if (status === 401) {
    return new SheetsApiError(
      'Google oturum süreniz doldu. Lütfen Google hesabınızla yeniden giriş yapın.',
      'UNAUTHORIZED'
    );
  }
  if (status === 403) {
    return new SheetsApiError(
      'Bu Google E-Tablo dosyasına yazma izniniz bulunmuyor.',
      'FORBIDDEN'
    );
  }
  if (status === 404) {
    return new SheetsApiError(
      'Bağlı Google E-Tablo dosyası bulunamadı. Bağlantıyı kontrol edin.',
      'NOT_FOUND'
    );
  }
  return new SheetsApiError(fallbackMessage, 'API_ERROR');
}

export async function resolveStudentCellTarget(params: {
  spreadsheetUrl: string;
  studentName: string;
  colIndex: number;
  accessToken: string;
}): Promise<SheetCellTarget> {
  const { spreadsheetUrl, studentName, colIndex, accessToken } = params;
  const parsed = parseGoogleSpreadsheetUrl(spreadsheetUrl);

  if (!parsed) {
    throw new SheetsApiError(
      'Geçerli bir Google E-Tablo bağlantısı kayıtlı değil. Lütfen Google Sheets linkini kaydedin.',
      'INVALID_URL'
    );
  }

  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${parsed.spreadsheetId}?fields=properties.title,sheets.properties`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!metaRes.ok) {
    const errText = await metaRes.text().catch(() => '');
    throw mapHttpError(
      metaRes.status,
      `Google E-Tablo bilgileri okunamadı (${metaRes.status}). ${errText}`
    );
  }

  const meta = (await metaRes.json()) as SpreadsheetMetadataResponse;
  const sheets = meta.sheets ?? [];
  if (sheets.length === 0 || !sheets[0].properties?.title) {
    throw new SheetsApiError(
      'Google E-Tablo içinde okunabilir bir çalışma sayfası bulunamadı.',
      'API_ERROR'
    );
  }

  const matchedSheet =
    parsed.gid !== null
      ? sheets.find((s) => s.properties?.sheetId === parsed.gid) ?? sheets[0]
      : sheets[0];

  const sheetTitle = matchedSheet.properties?.title ?? sheets[0].properties!.title!;
  const sheetId = matchedSheet.properties?.sheetId ?? 0;
  const spreadsheetTitle = meta.properties?.title ?? 'Google E-Tablo';

  const readRange = `${formatA1SheetPrefix(sheetTitle)}!A1:Z200`;
  const valuesRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${parsed.spreadsheetId}/values/${encodeURIComponent(readRange)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!valuesRes.ok) {
    throw mapHttpError(
      valuesRes.status,
      `Google E-Tablo verileri okunamadı (${valuesRes.status}).`
    );
  }

  const valuesData = (await valuesRes.json()) as ValuesGetResponse;
  const rows = valuesData.values ?? [];

  const columnLabel = String(colIndex + 1);
  const headerRow = rows[0] ?? [];

  // Match header column '1'..'5' if present; otherwise default to B..F (index colIndex + 1)
  const matchedColIndex = headerRow.findIndex(
    (cell) => normalizeTurkishText(String(cell ?? '')) === columnLabel
  );
  const targetColIndex = matchedColIndex >= 1 ? matchedColIndex : colIndex + 1;
  const columnLetter = columnIndexToLetter(targetColIndex);

  // Also check if column A has an explicit "ad soyad" column or use column 0
  const nameColIndex = Math.max(
    0,
    headerRow.findIndex((cell) => {
      const normalized = normalizeTurkishText(String(cell ?? ''));
      return normalized === 'ad soyad' || normalized === 'öğrenci' || normalized === 'ad';
    })
  );

  const normalizedStudent = normalizeTurkishText(studentName);
  let foundRowIndex = -1;
  for (let r = 0; r < rows.length; r++) {
    const cellName = rows[r]?.[nameColIndex] ?? '';
    if (normalizeTurkishText(String(cellName)) === normalizedStudent) {
      foundRowIndex = r;
      break;
    }
  }

  const isNewStudentRow = foundRowIndex === -1;
  const targetRowNumber = isNewStudentRow ? Math.max(rows.length + 1, 2) : foundRowIndex + 1;
  const currentValue =
    !isNewStudentRow && rows[foundRowIndex]?.[targetColIndex] !== undefined
      ? String(rows[foundRowIndex][targetColIndex])
      : '';

  const cellRange = `${formatA1SheetPrefix(sheetTitle)}!${columnLetter}${targetRowNumber}`;
  const displayRange = `${sheetTitle}!${columnLetter}${targetRowNumber}`;

  return {
    spreadsheetId: parsed.spreadsheetId,
    spreadsheetTitle,
    sheetTitle,
    sheetId,
    rowNumber: targetRowNumber,
    columnLetter,
    cellRange,
    displayRange,
    currentValue,
    isNewStudentRow,
    studentName,
    columnLabel,
  };
}

export async function writeMinusToGoogleSheet(params: {
  target: SheetCellTarget;
  accessToken: string;
}): Promise<void> {
  const { target, accessToken } = params;

  if (target.isNewStudentRow) {
    // Ensure student's name is also written into column A on the new row
    const nameRange = `${formatA1SheetPrefix(target.sheetTitle)}!A${target.rowNumber}`;
    const nameRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${target.spreadsheetId}/values/${encodeURIComponent(nameRange)}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          values: [[target.studentName]],
        }),
      }
    );

    if (!nameRes.ok) {
      throw mapHttpError(
        nameRes.status,
        `Öğrenci satırı eklenemedi (${nameRes.status}).`
      );
    }
  }

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${target.spreadsheetId}/values/${encodeURIComponent(target.cellRange)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [['-']],
      }),
    }
  );

  if (!res.ok) {
    throw mapHttpError(
      res.status,
      `Hücre Google E-Tabloya yazılamadı (${res.status}).`
    );
  }
}
