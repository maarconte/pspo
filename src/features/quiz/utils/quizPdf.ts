import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import type { Question } from '../../../utils/types';
import { getAnswerLabel, getAnswerStatus, isUserChoice } from './answerUtils';
import { computeDomainScores, type DomainScore } from './computeDomainScores';
import { SESSION_PASS_PERCENT, formatSessionDate, type SessionRow } from './sessionList';
import { getFormationLabel } from '../../../utils/helpers/formationLabel';

/**
 * PDF export of a finished quiz (STU-32): score, score per domain, then every
 * question with the user's answers and the corrections. Built from the quiz
 * data (not a screenshot), so the text stays sharp and selectable, and
 * downloaded directly.
 */

const PRIMARY = '#5236ab';
const SUCCESS = '#2e7d32';
const ERROR = '#c62828';
const MUTED = '#6b6b80';

export interface QuizPdfAnswer {
  label: string;
  isSelected: boolean;
  isCorrect: boolean;
}

export interface QuizPdfQuestion {
  number: number;
  title: string;
  domain?: string;
  isAnswered: boolean;
  answers: QuizPdfAnswer[];
  /** General feedback, as plain text. */
  feedback?: string;
}

export interface QuizPdfData {
  /** Module, e.g. "PSPO-I". */
  module: string;
  /** e.g. "3 Mar 2026" */
  date: string;
  /** e.g. "Session 3" (quiz review only). */
  sessionLabel?: string;
  successPercent: number;
  passPercent: number;
  correctCount: number;
  answeredCount: number;
  totalCount: number;
  domainScores: DomainScore[];
  questions: QuizPdfQuestion[];
}

/** Plain text of an HTML snippet (rich-text feedback), paragraphs on separate lines. */
export const htmlToText = (html: string | undefined): string => {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(
    html.replace(/<\/(p|div|li|h[1-6])>|<br\s*\/?>/gi, '$&\n'),
    'text/html',
  );
  return (doc.body.textContent ?? '')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
};

type RawAnswer = number | number[] | boolean | null | undefined;

const isAnswered = (answer: RawAnswer) =>
  answer !== null && answer !== undefined && !(Array.isArray(answer) && answer.length === 0);

/** Questions of the PDF from the quiz questions and the user's raw answers (same order). */
export const buildQuizPdfQuestions = (questions: (Question | undefined)[], answers: RawAnswer[]): QuizPdfQuestion[] =>
  questions.map((question, index) => {
    if (!question) {
      return { number: index + 1, title: 'This question is no longer available.', isAnswered: false, answers: [] };
    }
    const answer = answers[index];
    const count = question.answerType === 'TF' ? 2 : question.answers?.length ?? 0;
    return {
      number: index + 1,
      title: question.title,
      domain: question.domain?.trim() || undefined,
      isAnswered: isAnswered(answer),
      answers: Array.from({ length: count }, (_, idx) => {
        const status = getAnswerStatus(question, answer, idx);
        return {
          label: htmlToText(getAnswerLabel(question, idx)),
          isSelected: isUserChoice(question, answer, idx),
          isCorrect: status === 'success' || status === 'missed',
        };
      }),
      feedback: htmlToText(question.feedback) || undefined,
    };
  });

/** Score per domain of the PDF, from the same inputs as `buildQuizPdfQuestions`. */
export const buildQuizPdfDomainScores = (questions: (Question | undefined)[], answers: RawAnswer[]): DomainScore[] => {
  const known = questions.flatMap((q, i) => (q ? [{ q, answer: answers[i] }] : []));
  return computeDomainScores(
    known.map(({ q }) => q),
    known.map(({ answer }) => ({ answer: answer ?? undefined })),
  );
};

/** PDF data of a saved session (profile table and quiz review). */
export const buildSessionPdfData = (row: SessionRow, questionById: Map<string, Question>): QuizPdfData => {
  const details = row.session.details ?? [];
  const questions = details.map((d) => questionById.get(d.questionId));
  const answers = details.map((d) => d.userAnswer);
  return {
    module: getFormationLabel(row.formation),
    date: formatSessionDate(row.timestamp),
    sessionLabel: `Session ${row.number}`,
    successPercent: row.successPercent,
    passPercent: SESSION_PASS_PERCENT,
    correctCount: row.session.score,
    answeredCount: answers.filter(isAnswered).length,
    totalCount: details.length,
    domainScores: buildQuizPdfDomainScores(questions, answers),
    questions: buildQuizPdfQuestions(questions, answers),
  };
};

/** File name of a saved session's PDF. */
export const getSessionPdfFileName = (row: SessionRow): string =>
  getQuizPdfFileName(getFormationLabel(row.formation), row.timestamp);

const answerLine = ({ label, isSelected, isCorrect }: QuizPdfAnswer): Content => {
  // Glyphs available in pdfmake's Roboto (✔/✘ are not).
  const mark = isSelected ? (isCorrect ? '●' : '×') : isCorrect ? '○' : ' ';
  const color = isCorrect ? SUCCESS : isSelected ? ERROR : '#1a1a2e';
  const note = isSelected ? (isCorrect ? '' : '  (your answer)') : isCorrect ? '  (correct answer, not selected)' : '';
  return {
    columns: [
      { width: 14, text: mark, color, bold: true },
      { width: '*', text: [{ text: label, color, bold: isSelected || isCorrect }, { text: note, color: MUTED, italics: true }] },
    ],
    columnGap: 4,
    margin: [8, 2, 0, 2],
  };
};

const questionBlock = (question: QuizPdfQuestion): Content => ({
  unbreakable: true,
  margin: [0, 0, 0, 14],
  stack: [
    ...(question.domain ? [{ text: question.domain, color: PRIMARY, fontSize: 8, bold: true, margin: [0, 0, 0, 2] } as Content] : []),
    { text: `${question.number}. ${question.title}`, bold: true, fontSize: 11, margin: [0, 0, 0, 4] },
    ...(question.isAnswered
      ? []
      : [{ text: 'Not answered', color: ERROR, italics: true, fontSize: 9, margin: [8, 0, 0, 2] } as Content]),
    ...question.answers.map(answerLine),
    ...(question.feedback
      ? [
          {
            margin: [8, 6, 0, 0],
            table: {
              widths: ['*'],
              body: [[{ text: [{ text: 'Feedback: ', bold: true }, question.feedback], fontSize: 9, color: '#33334d' }]],
            },
            layout: { hLineWidth: () => 0, vLineWidth: () => 0, fillColor: () => '#f4f2fb', paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 6, paddingBottom: () => 6 },
          } as Content,
        ]
      : []),
  ],
});

/** pdfmake document of the quiz. */
export const buildQuizPdfDefinition = (data: QuizPdfData): TDocumentDefinitions => {
  const isPassed = data.successPercent >= data.passPercent;
  const heading = [data.module, data.sessionLabel].filter(Boolean).join(' — ');

  return {
    info: { title: `Study Group — ${heading} — ${data.date}` },
    pageSize: 'A4',
    pageMargins: [40, 50, 40, 50],
    defaultStyle: { font: 'Roboto', fontSize: 10, lineHeight: 1.2 },
    footer: (page, pages) => ({
      text: `Study Group — ${page} / ${pages}`,
      alignment: 'center',
      fontSize: 8,
      color: MUTED,
      margin: [0, 20, 0, 0],
    }),
    content: [
      { text: 'Study Group — Quiz results', color: PRIMARY, bold: true, fontSize: 10 },
      { text: heading, fontSize: 20, bold: true, margin: [0, 4, 0, 0] },
      { text: data.date, color: MUTED, margin: [0, 2, 0, 12] },
      {
        columns: [
          {
            width: 'auto',
            text: `${data.successPercent}%`,
            fontSize: 28,
            bold: true,
            color: isPassed ? SUCCESS : ERROR,
          },
          {
            width: '*',
            margin: [12, 6, 0, 0],
            stack: [
              { text: isPassed ? 'Passed' : 'Not passed', bold: true, color: isPassed ? SUCCESS : ERROR },
              {
                text: `${data.correctCount} correct out of ${data.answeredCount} answered (${data.totalCount} questions) — pass mark ${data.passPercent}%`,
                color: MUTED,
                fontSize: 9,
              },
            ],
          },
        ],
        margin: [0, 0, 0, 16],
      },
      ...(data.domainScores.length > 0
        ? [
            { text: 'Score per domain', bold: true, fontSize: 12, margin: [0, 0, 0, 6] } as Content,
            {
              table: {
                headerRows: 1,
                widths: ['*', 'auto', 'auto'],
                body: [
                  [
                    { text: 'Domain', bold: true },
                    { text: 'Correct', bold: true, alignment: 'right' },
                    { text: 'Score', bold: true, alignment: 'right' },
                  ],
                  ...data.domainScores.map((s) => [
                    s.domain,
                    { text: `${s.correct}/${s.total}`, alignment: 'right' },
                    { text: `${s.percentage}%`, alignment: 'right' },
                  ]),
                ],
              },
              layout: 'lightHorizontalLines',
              margin: [0, 0, 0, 16],
            } as Content,
          ]
        : []),
      { text: 'Questions and corrections', bold: true, fontSize: 12, margin: [0, 4, 0, 4] },
      {
        text: [
          { text: '●', color: SUCCESS, bold: true },
          '  your correct answer      ',
          { text: '×', color: ERROR, bold: true },
          '  your wrong answer      ',
          { text: '○', color: SUCCESS, bold: true },
          '  correct answer you did not select',
        ],
        color: MUTED,
        fontSize: 8,
        margin: [0, 0, 0, 10],
      },
      ...data.questions.map(questionBlock),
    ],
  };
};

/** "study-group-pspo-i-2026-03-03.pdf" */
export const getQuizPdfFileName = (module: string, timestamp: number): string => {
  const d = new Date(timestamp);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const slug = module.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'quiz';
  return `study-group-${slug}-${day}.pdf`;
};

/** Generates the PDF and downloads it. pdfmake (~1 MB) is only loaded on first export. */
export const downloadQuizPdf = async (data: QuizPdfData, fileName: string): Promise<void> => {
  const [{ default: pdfMake }, { default: pdfFonts }] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]);
  // pdfmake 0.2.x: vfs_fonts exports the Roboto font files directly.
  pdfMake.vfs = pdfFonts as unknown as Record<string, string>;
  await new Promise<void>((resolve) => {
    pdfMake.createPdf(buildQuizPdfDefinition(data)).download(fileName, () => resolve());
  });
};
