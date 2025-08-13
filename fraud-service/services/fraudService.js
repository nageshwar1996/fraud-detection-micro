const fraudStore = require("../models/fraudStore");
const logger = require("../utils/logger");

const recentTx = new Map(); // userId => lastTimestamp (ms)
const processedTx = new Set(); // dedup by transactionId

async function processTransaction(tx) {
  logger.info("Transaction received", { transactionId: tx.transactionId, userId: tx.userId });

  // basic dedup check
  if (processedTx.has(tx.transactionId)) {
    logger.info("Duplicate transaction ignored", { transactionId: tx.transactionId });
    return;
  }
  processedTx.add(tx.transactionId);

  const violations = [];

  // Rule 1: amount > 5000 and location !== "USA"
  if (tx.amount > 5000 && String(tx.location).toUpperCase() !== "USA") {
    violations.push("High amount from foreign location");
  }

  // Rule 2: multiple tx from same user in < 10s
  const ts = new Date(tx.timestamp).getTime();
  const last = recentTx.get(tx.userId);
  if (last && ts - last < 10_000) {
    violations.push("Multiple transactions within 10 seconds");
  }
  recentTx.set(tx.userId, ts);

  // Rule 3: amount divisible by 1000 (round number)
  if (tx.amount % 1000 === 0) {
    violations.push("Round amount divisible by 1000");
  }

  if (violations.length > 0) {
    const fraudRecord = {
      ...tx,
      violations,
      detectedAt: new Date().toISOString(),
    };

    // store and log
    fraudStore.addFraud(fraudRecord);
    logger.warn("Fraud detected", { transactionId: tx.transactionId, userId: tx.userId, violations, timestamp: tx.timestamp });

  } else {
    logger.info("Transaction passed fraud rules", { transactionId: tx.transactionId });
  }
}

module.exports = { processTransaction };
