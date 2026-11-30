import { describe, expect, it } from 'vitest';
import type { Question } from '../../../utils/types';
import {
  buildQuizPdfDefinition,
  buildQuizPdfDomainScores,
  buildQuizPdfQuestions,
  getQuizPdfFileName,
  htmlToText,
  type QuizPdfData,
} from './quizPdf';

const single = {
  id: 'q1',
  title: 'Who owns the Product Backlog?',
  answerType: 'S',
  answers: ['The Product Owner', 'The Scrum Master'],
  answer: 0,
  domain: 'Product Backlog',
  feedback: '<p>The <strong>Product Owner</strong> is accountable.</p><p>Always.</p>',
} as unknown as Question;

const multiple = {
  id: 'q2',
  title: 'Which are Scrum events?',
  answerType: 'M',
  answers: ['Sprint Review', 'Release Party', 'Daily Scrum'],
  answer: [0, 2],
  domain: 'Events',
} as unknown as Question;

describe('quizPdf', () => {
  it('turns rich-text HTML into plain lines', () => {
    expect(htmlToText(single.feedback)).toBe('The Product Owner is accountable.\nAlways.');
    expect(htmlToText(undefined)).toBe('');
  });

  it('marks selected and correct answers of each question', () => {
    const [q1, q2, q3] = buildQuizPdfQuestions([single, multiple, undefined], [1, [0], undefined]);

    expect(q1).toMatchObject({ number: 1, domain: 'Product Backlog', isAnswered: true });
    expect(q1.answers).toEqual([
      { label: 'The Product Owner', isSelected: false, isCorrect: true },
      { label: 'The Scrum Master', isSelected: true, isCorrect: false },
    ]);
    expect(q1.feedback).toBe('The Product Owner is accountable.\nAlways.');

    expect(q2.answers.map((a) => [a.isSelected, a.isCorrect])).toEqual([
      [true, true],
      [false, false],
      [false, true],
    ]);
    expect(q3).toMatchObject({ title: 'This question is no longer available.', isAnswered: false });
  });

  it('flags unanswered questions', () => {
    expect(buildQuizPdfQuestions([single], [undefined])[0].isAnswered).toBe(false);
    expect(buildQuizPdfQuestions([multiple], [[]])[0].isAnswered).toBe(false);
  });

  it('computes the score per domain, ignoring deleted questions', () => {
    expect(buildQuizPdfDomainScores([single, multiple, undefined], [0, [0], 1])).toEqual([
      { domain: 'Events', correct: 0, total: 1, percentage: 0 },
      { domain: 'Product Backlog', correct: 1, total: 1, percentage: 100 },
    ]);
  });

  it('names the file after the module and the day', () => {
    expect(getQuizPdfFileName('PSPO-I', new Date(2026, 2, 3, 10).getTime())).toBe('study-group-pspo-i-2026-03-03.pdf');
    expect(getQuizPdfFileName('', 0)).toMatch(/^study-group-quiz-/);
  });

  it('generates a real PDF document', async () => {
    const data: QuizPdfData = {
      module: 'PSPO-I',
      date: '3 Mar 2026',
      sessionLabel: 'Session 2',
      successPercent: 50,
      passPercent: 85,
      correctCount: 1,
      answeredCount: 2,
      totalCount: 2,
      domainScores: buildQuizPdfDomainScores([single, multiple], [0, [1]]),
      questions: buildQuizPdfQuestions([single, multiple], [0, [1]]),
    };
    const { default: pdfMake } = await import('pdfmake/build/pdfmake');
    const { default: pdfFonts } = await import('pdfmake/build/vfs_fonts');
    pdfMake.vfs = pdfFonts as unknown as Record<string, string>;

    const buffer = await new Promise<Uint8Array>((resolve) =>
      pdfMake.createPdf(buildQuizPdfDefinition(data)).getBuffer((b: Uint8Array) => resolve(b)),
    );
    expect(new TextDecoder().decode(buffer.slice(0, 5))).toBe('%PDF-');
  }, 20000);
});
