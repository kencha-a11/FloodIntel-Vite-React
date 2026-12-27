export interface ApiErrorFields {
  status: number;
  errors: Record<string, string[]>;
}

/**
 * Typed error thrown by apiRequest on non-2xx responses.
 * `userMessage` is a safe string to show in UI banners.
 */
export class ApiError extends Error implements ApiErrorFields {
  status: number;
  errors: Record<string, string[]>;

  constructor(message: string, status: number, errors: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }

  get userMessage(): string {
    if (this.status === 401) return 'Session expired. Please sign in again.';
    if (this.status === 403) return 'You do not have permission to do that.';
    if (this.status === 404) return 'Not found.';
    if (this.status >= 500) return 'Server error. Please try again.';
    return this.message;
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}
