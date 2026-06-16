// Manual mock for the MySQL connection pool (config/database).
// Tests configure query() / getConnection() return values per case.
const query = jest.fn();
const getConnection = jest.fn();

module.exports = { query, getConnection };
