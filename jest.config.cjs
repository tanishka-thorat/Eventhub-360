module.exports = {
  testEnvironment: "node",
  setupFilesAfterEnv: ["<rootDir>/test/jest.setup.cjs"],
  testMatch: ["<rootDir>/test/**/*.test.js"],
  moduleNameMapper: {
    // The controllers import the DB pool via "../config/database" (a path that
    // does not exist in this flat repo layout). Redirect that request to a mock.
    "^\\.\\./config/database$": "<rootDir>/test/__mocks__/database.js",
  },
  clearMocks: true,
  collectCoverageFrom: [
    "*Controller.js",
    "!**/node_modules/**",
  ],
  coverageDirectory: "<rootDir>/coverage",
  coverageReporters: ["text", "text-summary", "lcov"],
};
