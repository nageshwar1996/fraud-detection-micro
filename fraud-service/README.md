# Fraud Service

A microservice for managing fraud detection and reporting.

## Installation

```bash
npm install
```

## Running the Service

```bash
npm start
```

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode (for development)
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

### Test Structure

The tests are organized as follows:

- `routes/__tests__/fraudRoutes.test.js` - Unit tests for the fraud routes API
- Tests cover both GET endpoints:
  - `GET /frauds` - Returns all frauds
  - `GET /frauds/:userId` - Returns frauds for a specific user

### Test Coverage

The tests include:

- ✅ Happy path scenarios
- ✅ Error handling
- ✅ Edge cases (empty results, special characters in userId)
- ✅ Response format validation
- ✅ HTTP status codes
- ✅ Mocking of dependencies

### Test Commands Explained

- `npm test` - Runs Jest in normal mode
- `npm run test:watch` - Runs Jest in watch mode, automatically re-running tests when files change
- `npm run test:coverage` - Generates a coverage report showing which lines of code are tested

### Coverage Report

After running `npm run test:coverage`, you can find the coverage report in:
- Console output (summary)
- `coverage/lcov-report/index.html` (detailed HTML report)
- `coverage/lcov.info` (LCOV format for CI/CD)

## API Endpoints

### GET /frauds
Returns all fraud records.

**Response:**
```json
[
  {
    "id": 1,
    "userId": "user1",
    "type": "payment_fraud",
    "amount": 100
  }
]
```

### GET /frauds/:userId
Returns fraud records for a specific user.

**Parameters:**
- `userId` (string) - The user ID to filter by

**Response:**
```json
[
  {
    "id": 1,
    "userId": "user123",
    "type": "payment_fraud",
    "amount": 100
  }
]
```

## Error Handling

Both endpoints return:
- `200` - Success with data
- `500` - Internal server error (with error message)
- `404` - Route not found (for invalid paths)
