// services/auth/AuthError.js
//
// Small typed error used by the auth services so API handlers can map failures
// to stable HTTP statuses and machine-readable codes without leaking details.
class AuthError extends Error {
  constructor(code, message, status = 400, extra = {}) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.status = status;
    this.extra = extra;
  }

  toJSON() {
    return {
      error: this.code,
      code: this.code,
      message: this.message,
      ...this.extra,
    };
  }
}

module.exports = AuthError;
