// Imported FIRST by test scripts. ES module imports are hoisted, so environment variables set in a
// test file's body run *after* '../server' has already been evaluated (which would start the real
// server on port 3000 with production settings). Setting them in this module avoids that.
process.env.TEST_MODE = 'true';
process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'zema-test-secret-key-2026';
export {};
