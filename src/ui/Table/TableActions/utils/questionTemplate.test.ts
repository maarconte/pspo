import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { parseCsvRow } from './csvImport';
import {
  TEMPLATE_COLUMNS,
  TEMPLATE_SHEET_NAME,
  buildQuestionTemplate,
  getQuestionTemplateFileName,
  isExcelFile,
  readQuestionWorkbook,
} from './questionTemplate';

const toArrayBuffer = (buffer: ExcelJS.Buffer): ArrayBuffer => {
  const bytes = new Uint8Array(buffer as ArrayBuffer);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
};

describe('question template', () => {
  it('has the import columns, drop-downs and examples on a separate sheet', async () => {
    const workbook = await buildQuestionTemplate(['Scrum Theory', 'Scrum Events']);
    const sheet = workbook.getWorksheet(TEMPLATE_SHEET_NAME)!;

    const headers: string[] = [];
    sheet.getRow(1).eachCell((cell) => headers.push(cell.text));
    expect(headers).toEqual(TEMPLATE_COLUMNS);
    expect(headers).toEqual(expect.arrayContaining(['title', 'answerType', 'correctAnswer', 'answer1', 'explanation1']));

    expect(sheet.getCell('B2').dataValidation).toMatchObject({ type: 'list', formulae: ['Lists!$A$1:$A$3'] });
    expect(sheet.getCell('C2').dataValidation).toMatchObject({ type: 'list', formulae: ['Lists!$B$1:$B$2'] });
    expect(workbook.getWorksheet('Lists')!.getCell('B2').value).toBe('Scrum Events');

    // The Questions sheet starts empty: examples are never imported by mistake.
    expect(sheet.actualRowCount).toBe(1);
    expect(workbook.getWorksheet('Examples')!.actualRowCount).toBe(4);
  });

  it('has no domain drop-down without domains', async () => {
    const workbook = await buildQuestionTemplate();
    expect(workbook.getWorksheet(TEMPLATE_SHEET_NAME)!.getCell('C2').dataValidation).toBeUndefined();
  });

  it('reads back a filled-in template as importable questions', async () => {
    const workbook = await buildQuestionTemplate();
    const sheet = workbook.getWorksheet(TEMPLATE_SHEET_NAME)!;
    sheet.getRow(2).values = ['Who orders the Product Backlog?', 'S', 'Scrum Team', '2', 'Scrum Master', 'Product Owner'];
    // Row 3 left empty on purpose: line numbers must still match Excel's.
    sheet.getRow(4).values = ['Pick two events', 'M', '', '1,3', 'Sprint Review', 'Release Planning', 'Daily Scrum'];
    sheet.getRow(5).values = ['The Sprint Goal can change.', 'TF', '', 'false'];
    sheet.getRow(6).values = ['', 'S'];

    const buffer = await workbook.xlsx.writeBuffer();
    const rows = await readQuestionWorkbook(toArrayBuffer(buffer));

    expect(rows.map((r) => r.line)).toEqual([2, 4, 5, 6]);
    const parsed = rows.map(({ row, line }) => parseCsvRow(row, line, 'pspo-I'));
    expect(parsed[0]).toEqual({
      question: expect.objectContaining({
        title: 'Who orders the Product Backlog?',
        answerType: 'S',
        answers: ['Scrum Master', 'Product Owner'],
        answer: 1,
        domain: 'Scrum Team',
        type: 'pspo-I',
      }),
    });
    expect(parsed[1]).toEqual({ question: expect.objectContaining({ answer: [0, 2] }) });
    expect(parsed[2]).toEqual({ question: expect.objectContaining({ answerType: 'TF', answer: false }) });
    expect(parsed[3]).toEqual({ error: 'Ligne 6 : titre manquant' });
  });

  it('names the file after the module', () => {
    expect(getQuestionTemplateFileName('PSPO-I')).toBe('question-template-pspo-i.xlsx');
    expect(getQuestionTemplateFileName()).toBe('question-template.xlsx');
    expect(isExcelFile(new File([], 'questions.XLSX'))).toBe(true);
    expect(isExcelFile(new File([], 'questions.csv'))).toBe(false);
  });
});
