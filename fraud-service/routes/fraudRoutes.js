const express = require("express");
const router = express.Router();
const fraudStore = require("../models/fraudStore");

router.get("/", (req, res) => {
  try {
    const frauds = fraudStore.getAllFrauds();
    res.json(frauds);
  } catch (error) {
    console.error('Error fetching all frauds:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get("/:userId", (req, res) => {
  try {
    const { userId } = req.params;
    const frauds = fraudStore.getFraudsByUser(userId);
    res.json(frauds);
  } catch (error) {
    console.error('Error fetching frauds for user:', req.params.userId, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;