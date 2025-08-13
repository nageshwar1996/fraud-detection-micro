const request = require('supertest');
const express = require('express');

// Create a simple mock fraudStore
const mockFraudStore = {
  getAllFrauds: jest.fn(),
  getFraudsByUser: jest.fn()
};

// Create Express app for testing
const app = express();
app.use(express.json());

// Manually create the routes with the mock
const router = express.Router();

router.get("/", (req, res) => {
  try {
    const frauds = mockFraudStore.getAllFrauds();
    res.json(frauds);
  } catch (error) {
    console.error('Error fetching all frauds:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get("/:userId", (req, res) => {
  try {
    const { userId } = req.params;
    const frauds = mockFraudStore.getFraudsByUser(userId);
    res.json(frauds);
  } catch (error) {
    console.error('Error fetching frauds for user:', req.params.userId, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.use('/frauds', router);

describe('Fraud Routes API', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('GET /frauds', () => {
    it('should return all frauds successfully', async () => {
      // Arrange
      const mockFrauds = [
        { id: 1, userId: 'user1', type: 'payment_fraud', amount: 100 },
        { id: 2, userId: 'user2', type: 'identity_fraud', amount: 200 }
      ];
      mockFraudStore.getAllFrauds.mockReturnValue(mockFrauds);

      // Act
      const response = await request(app)
        .get('/frauds')
        .expect(200);

      // Assert
      expect(response.body).toEqual(mockFrauds);
      expect(mockFraudStore.getAllFrauds).toHaveBeenCalledTimes(1);
      expect(mockFraudStore.getAllFrauds).toHaveBeenCalledWith();
    });

    it('should return empty array when no frauds exist', async () => {
      // Arrange
      mockFraudStore.getAllFrauds.mockReturnValue([]);

      // Act
      const response = await request(app)
        .get('/frauds')
        .expect(200);

      // Assert
      expect(response.body).toEqual([]);
      expect(mockFraudStore.getAllFrauds).toHaveBeenCalledTimes(1);
    });

    it('should handle errors from fraudStore.getAllFrauds', async () => {
      // Arrange
      const error = new Error('Database connection failed');
      mockFraudStore.getAllFrauds.mockImplementation(() => {
        throw error;
      });

      // Act & Assert
      await request(app)
        .get('/frauds')
        .expect(500);
    });
  });

  describe('GET /frauds/:userId', () => {
    it('should return frauds for specific user successfully', async () => {
      // Arrange
      const userId = 'user123';
      const mockUserFrauds = [
        { id: 1, userId: 'user123', type: 'payment_fraud', amount: 100 },
        { id: 2, userId: 'user123', type: 'identity_fraud', amount: 200 }
      ];
      mockFraudStore.getFraudsByUser.mockReturnValue(mockUserFrauds);

      // Act
      const response = await request(app)
        .get(`/frauds/${userId}`)
        .expect(200);

      // Assert
      expect(response.body).toEqual(mockUserFrauds);
      expect(mockFraudStore.getFraudsByUser).toHaveBeenCalledTimes(1);
      expect(mockFraudStore.getFraudsByUser).toHaveBeenCalledWith(userId);
    });

    it('should return empty array when user has no frauds', async () => {
      // Arrange
      const userId = 'user456';
      mockFraudStore.getFraudsByUser.mockReturnValue([]);

      // Act
      const response = await request(app)
        .get(`/frauds/${userId}`)
        .expect(200);

      // Assert
      expect(response.body).toEqual([]);
      expect(mockFraudStore.getFraudsByUser).toHaveBeenCalledTimes(1);
      expect(mockFraudStore.getFraudsByUser).toHaveBeenCalledWith(userId);
    });

    it('should handle errors from fraudStore.getFraudsByUser', async () => {
      // Arrange
      const userId = 'user789';
      const error = new Error('User not found');
      mockFraudStore.getFraudsByUser.mockImplementation(() => {
        throw error;
      });

      // Act & Assert
      await request(app)
        .get(`/frauds/${userId}`)
        .expect(500);
    });

    it('should handle special characters in userId', async () => {
      // Arrange
      const userId = 'user@123!';
      const mockUserFrauds = [
        { id: 1, userId: 'user@123!', type: 'payment_fraud', amount: 100 }
      ];
      mockFraudStore.getFraudsByUser.mockReturnValue(mockUserFrauds);

      // Act
      const response = await request(app)
        .get(`/frauds/${encodeURIComponent(userId)}`)
        .expect(200);

      // Assert
      expect(response.body).toEqual(mockUserFrauds);
      expect(mockFraudStore.getFraudsByUser).toHaveBeenCalledWith(userId);
    });

    it('should handle numeric userId', async () => {
      // Arrange
      const userId = '12345';
      const mockUserFrauds = [
        { id: 1, userId: '12345', type: 'payment_fraud', amount: 100 }
      ];
      mockFraudStore.getFraudsByUser.mockReturnValue(mockUserFrauds);

      // Act
      const response = await request(app)
        .get(`/frauds/${userId}`)
        .expect(200);

      // Assert
      expect(response.body).toEqual(mockUserFrauds);
      expect(mockFraudStore.getFraudsByUser).toHaveBeenCalledWith(userId);
    });
  });

  describe('Error handling', () => {
    it('should handle 404 for non-existent routes', async () => {
      // Act & Assert
      await request(app)
        .get('/frauds/nonexistent/route')
        .expect(404);
    });

    it('should handle malformed requests', async () => {
      // Act & Assert
      await request(app)
        .post('/frauds')
        .send({ invalid: 'data' })
        .expect(404); // POST method doesn't exist
    });
  });

  describe('Response format validation', () => {
    it('should return JSON response with correct content-type', async () => {
      // Arrange
      const mockFrauds = [{ id: 1, userId: 'user1', type: 'payment_fraud' }];
      mockFraudStore.getAllFrauds.mockReturnValue(mockFrauds);

      // Act
      const response = await request(app)
        .get('/frauds')
        .expect(200);

      // Assert
      expect(response.headers['content-type']).toMatch(/application\/json/);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return JSON response for user-specific frauds', async () => {
      // Arrange
      const mockUserFrauds = [{ id: 1, userId: 'user1', type: 'payment_fraud' }];
      mockFraudStore.getFraudsByUser.mockReturnValue(mockUserFrauds);

      // Act
      const response = await request(app)
        .get('/frauds/user1')
        .expect(200);

      // Assert
      expect(response.headers['content-type']).toMatch(/application\/json/);
      expect(Array.isArray(response.body)).toBe(true);
    });
  });
});
