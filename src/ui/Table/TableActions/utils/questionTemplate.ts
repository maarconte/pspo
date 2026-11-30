import type { Workbook, Worksheet } from "exceljs";
import type { CsvQuestionRow } from "./csvImport";

/**
 * Excel (.xlsx) side of the question import: a downloadable template whose
 * columns are the ones `parseCsvRow` reads, and the reader for a filled-in
 * template. Both CSV and .xlsx files go through the same row parsing.
 * exceljs (~1 MB) is only loaded when a template is downloaded or an .xlsx
 * file is imported.
 */

export const TEMPLATE_SHEET_NAME = "Questions";
const LISTS_SHEET_NAME = "Lists";
const INSTRUCTIONS_SHEET_NAME = "Instructions";
/** Answer options (and explanations) offered by the template; the import accepts more. */
export const TEMPLATE_ANSWER_COUNT = 6;
/** Rows prepared with drop-downs and text formats. */
const TEMPLATE_ROWS = 500;

const answerColumns = (prefix: string) =>
  Array.from({ length: TEMPLATE_ANSWER_COUNT }, (_, i) => `${prefix}${i + 1}`);

export const TEMPLATE_COLUMNS = [
  "title",
  "answerType",
  "domain",
  "correctAnswer",
  ...answerColumns("answer"),
  "feedback",
  ...answerColumns("explanation"),
];

const COLUMN_NOTES: Record<string, string> = {
  title: "Required. The question.",
  answerType: "Required. S = single answer, M = multiple answers, TF = true/false.",
  domain: "Optional. Topic of the question (one of the module's domains).",
  correctAnswer:
    "Required. S: number of the correct answer column (e.g. 2). M: numbers separated by commas (e.g. 1,3). TF: true or false.",
  answer1: "Answer options in answer1, answer2… Leave empty for TF questions.",
  feedback: "Optional. Explanation shown after answering.",
  explanation1: "Optional. Explanation of answer N. For TF: explanation1 = True, explanation2 = False.",
};

const COLUMN_WIDTHS: Record<string, number> = {
  title: 60,
  answerType: 13,
  domain: 26,
  correctAnswer: 15,
  feedback: 50,
};

type ExampleRow = Partial<Record<(typeof TEMPLATE_COLUMNS)[number], string>>;

const EXAMPLES: ExampleRow[] = [
  {
    title: "Who is accountable for ordering the Product Backlog?",
    answerType: "S",
    correctAnswer: "2",
    answer1: "The Scrum Master",
    answer2: "The Product Owner",
    answer3: "The Developers",
    feedback: "The Product Owner is accountable for effective Product Backlog management.",
  },
  {
    title: "Which are Scrum events? (choose 2)",
    answerType: "M",
    correctAnswer: "1,3",
    answer1: "Sprint Review",
    answer2: "Release Planning",
    answer3: "Daily Scrum",
    answer4: "Backlog Grooming Meeting",
  },
  {
    title: "The Sprint Goal can change during the Sprint.",
    answerType: "TF",
    correctAnswer: "false",
    feedback: "The Sprint Goal is fixed; the scope may be clarified and renegotiated.",
    explanation2: "No changes are made that would endanger the Sprint Goal.",
  },
];

const loadExcelJs = async () => {
  const mod = await import("exceljs");
  // The browser build is UMD: the API may sit on `default`.
  return (mod as unknown as { default?: typeof mod }).default ?? mod;
};

const styleHeader = (sheet: Worksheet) => {
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF5236AB" } };
  header.alignment = { vertical: "middle" };
  header.height = 22;
  sheet.views = [{ state: "frozen", ySplit: 1 }];
};

const setColumns = (sheet: Worksheet) => {
  sheet.columns = TEMPLATE_COLUMNS.map((key) => ({
    header: key,
    key,
    width: COLUMN_WIDTHS[key] ?? (key.startsWith("explanation") ? 40 : 28),
    // Text format: Excel would otherwise turn "1,3" into a number or "true" into TRUE.
    style: { numFmt: "@", alignment: { wrapText: true, vertical: "top" } },
  }));
};

/** Builds the template workbook. `domains` (the module's) feed the domain drop-down. */
export const buildQuestionTemplate = async (domains: string[] = []): Promise<Workbook> => {
  const ExcelJS = await loadExcelJs();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Study Group";

  // Questions: the sheet to fill in, read back by the import.
  const sheet = workbook.addWorksheet(TEMPLATE_SHEET_NAME);
  setColumns(sheet);
  styleHeader(sheet);
  TEMPLATE_COLUMNS.forEach((key, i) => {
    const note = COLUMN_NOTES[key];
    if (note) sheet.getRow(1).getCell(i + 1).note = note;
  });

  // Drop-down values live on a hidden sheet (inline lists are limited to 255 characters).
  const lists = workbook.addWorksheet(LISTS_SHEET_NAME, { state: "hidden" });
  ["S", "M", "TF"].forEach((type, i) => (lists.getCell(i + 1, 1).value = type));
  domains.forEach((domain, i) => (lists.getCell(i + 1, 2).value = domain));

  const typeColumn = TEMPLATE_COLUMNS.indexOf("answerType") + 1;
  const domainColumn = TEMPLATE_COLUMNS.indexOf("domain") + 1;
  for (let row = 2; row <= TEMPLATE_ROWS + 1; row++) {
    sheet.getCell(row, typeColumn).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: [`${LISTS_SHEET_NAME}!$A$1:$A$3`],
      showErrorMessage: true,
      errorTitle: "Invalid answer type",
      error: "Choose S, M or TF.",
    };
    if (domains.length > 0) {
      sheet.getCell(row, domainColumn).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: [`${LISTS_SHEET_NAME}!$B$1:$B$${domains.length}`],
        showErrorMessage: true,
        errorStyle: "warning",
        errorTitle: "Unknown domain",
        error: "This domain is not one of the module's domains.",
      };
    }
  }

  // Instructions + examples (on their own sheet so they are never imported).
  const help = workbook.addWorksheet(INSTRUCTIONS_SHEET_NAME);
  help.getColumn(1).width = 110;
  const lines = [
    "How to import questions",
    "",
    `1. Fill in the "${TEMPLATE_SHEET_NAME}" sheet: one row per question. Only that sheet is imported.`,
    "2. title, answerType and correctAnswer are required.",
    "3. answerType: S = single answer, M = multiple answers, TF = true/false.",
    "4. correctAnswer: S → number of the correct answerN column (e.g. 2); M → numbers separated by commas (e.g. 1,3); TF → true or false.",
    "5. Answer options go in answer1, answer2… (leave them empty for TF). Add answer7, answer8… columns if needed.",
    "6. feedback and explanationN are optional. For TF, explanation1 explains True and explanation2 explains False.",
    "7. Save as .xlsx (or CSV) and import it from the questions page or the modules page. Questions are added to the selected module.",
    "",
    "Examples:",
  ];
  lines.forEach((text, i) => {
    const cell = help.getCell(i + 1, 1);
    cell.value = text;
    if (i === 0) cell.font = { bold: true, size: 14 };
  });
  help.getCell(lines.length, 1).font = { bold: true };

  const examples = workbook.addWorksheet("Examples");
  setColumns(examples);
  styleHeader(examples);
  EXAMPLES.forEach((example) => examples.addRow(example));

  return workbook;
};

/** "question-template-pspo-i.xlsx" */
export const getQuestionTemplateFileName = (moduleTitle?: string) => {
  const slug = (moduleTitle ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug ? `question-template-${slug}.xlsx` : "question-template.xlsx";
};

/** Builds the template and downloads it. */
export const downloadQuestionTemplate = async (options: { moduleTitle?: string; domains?: string[] } = {}) => {
  const workbook = await buildQuestionTemplate(options.domains);
  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(
    new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = getQuestionTemplateFileName(options.moduleTitle);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};

export const isExcelFile = (file: File) => /\.xlsx$/i.test(file.name);

/**
 * Rows of an .xlsx file, as the CSV import reads them: header names from the
 * first row, every value as text, with their Excel line number. Reads the "Questions" sheet, or the first
 * sheet when there is none. Empty rows are skipped.
 */
export const readQuestionWorkbook = async (
  data: ArrayBuffer,
): Promise<Array<{ line: number; row: CsvQuestionRow }>> => {
  const ExcelJS = await loadExcelJs();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(data);
  const sheet = workbook.getWorksheet(TEMPLATE_SHEET_NAME) ?? workbook.worksheets[0];
  if (!sheet) return [];

  const headers: string[] = [];
  sheet.getRow(1).eachCell((cell, column) => {
    headers[column] = cell.text.trim();
  });

  const rows: Array<{ line: number; row: CsvQuestionRow }> = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const values: CsvQuestionRow = {};
    row.eachCell((cell, column) => {
      const header = headers[column];
      const text = cell.text.trim();
      if (header && text) values[header] = text;
    });
    if (Object.keys(values).length > 0) rows.push({ line: rowNumber, row: values });
  });
  return rows;
};
