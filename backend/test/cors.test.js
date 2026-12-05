const test = require('node:test');
const assert = require('node:assert/strict');

const allowCors = require('../api/_utils/cors');

function mockResponse() {
  return {
    headers: {},
    statusCode: null,
    ended: false,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
}

test('allowCors answers preflight requests without calling the handler', async () => {
  const wrapped = allowCors(() => {
    throw new Error('handler should not run for OPTIONS');
  });
  const res = mockResponse();

  await wrapped({ method: 'OPTIONS' }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.ended, true);
  assert.equal(res.headers['access-control-allow-origin'], 'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app');
});

test('allowCors forwards normal requests to the handler', async () => {
  let called = false;
  const wrapped = allowCors(async (req, res) => {
    called = true;
    res.status(204).end();
  });
  const res = mockResponse();

  await wrapped({ method: 'POST' }, res);

  assert.equal(called, true);
  assert.equal(res.statusCode, 204);
});
