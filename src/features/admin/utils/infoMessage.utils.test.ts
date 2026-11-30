import { describe, expect, it } from 'vitest';
import { validateInfoMessageForm } from './infoMessage.utils';

describe('validateInfoMessageForm', () => {
  it('requires both fields', () => {
    expect(validateInfoMessageForm('', '  ')).toEqual({
      title: 'This field is required',
      message: 'This field is required',
    });
  });

  it('limits the title to 50 and the message to 500 characters', () => {
    expect(validateInfoMessageForm('a'.repeat(51), 'b'.repeat(501))).toEqual({
      title: '50 characters max',
      message: '500 characters max',
    });
  });

  it('accepts fields at the limit', () => {
    expect(validateInfoMessageForm('a'.repeat(50), 'b'.repeat(500))).toEqual({});
  });
});
