// Silence the controllers' fallback logging so test output stays readable.
// The controllers intentionally console.error/console.log on DB failures.
beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(console, "log").mockImplementation(() => {});
});
