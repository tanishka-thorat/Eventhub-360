// Shared test helpers for building Express req/res doubles.

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

function mockReq(overrides = {}) {
  return {
    body: {},
    params: {},
    query: {},
    files: {},
    ...overrides,
  };
}

module.exports = { mockRes, mockReq };
