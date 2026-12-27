import { describe, it, expect } from 'vitest';
import { ApiError, isApiError } from './ApiError';

describe('ApiError', () => {
  it('carries status and errors', () => {
    const e = new ApiError('boom', 400, { name: ['required'] });
    expect(e.status).toBe(400);
    expect(e.errors.name).toEqual(['required']);
    expect(isApiError(e)).toBe(true);
  });

  it('maps 401 to a session-expired userMessage', () => {
    expect(new ApiError('unauthorized', 401).userMessage).toMatch(/session expired/i);
  });

  it('maps 500 to a server-error userMessage', () => {
    expect(new ApiError('boom', 500).userMessage).toMatch(/server error/i);
  });

  it('isApiError is false for plain Error', () => {
    expect(isApiError(new Error('x'))).toBe(false);
  });
});
