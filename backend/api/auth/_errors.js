// api/auth/_errors.js
function sendAuthError(res, error, fallbackMessage = 'Internal Server Error') {
  if (error && typeof error.status === 'number' && typeof error.code === 'string') {
    const payload =
      typeof error.toJSON === 'function'
        ? error.toJSON()
        : { error: error.code, code: error.code, message: error.message };
    return res.status(error.status).json(payload);
  }

  console.error('[auth] unexpected error:', error);
  return res.status(500).json({
    error: 'INTERNAL_ERROR',
    code: 'INTERNAL_ERROR',
    message: fallbackMessage,
  });
}

module.exports = { sendAuthError };
