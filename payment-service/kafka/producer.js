const { Kafka } = require("kafkajs");
const logger = require("../utils/logger");

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || "fraud-service",
  brokers: process.env.KAFKA_BROKERS.split(',').map(b => b.trim()) || ["localhost:9092"]
});

const producer = kafka.producer({
  retry: {
    initialRetryTime: 100,
    retries: 8
  }
});

async function initProducer() {
  let retryCount = 0;
  const maxRetries = 5;
  
  while (retryCount < maxRetries) {
    try {
      await producer.connect();
      logger.info("Kafka producer connected successfully");
      return;
    } catch (err) {
      retryCount++;
      logger.error(`Failed to connect Kafka producer (attempt ${retryCount}/${maxRetries})`, err);
      
      if (retryCount >= maxRetries) {
        logger.error("Max retries exceeded, throwing error");
        throw err;
      }
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, 5000 * retryCount));
    }
  }
}

async function publishTransaction(transaction) {
  try {
    const topic = process.env.KAFKA_TOPIC;
    await producer.send({
      topic,
      messages: [{ value: JSON.stringify(transaction) }],
    });
    logger.info("Published transaction to Kafka", { transactionId: transaction.transactionId });
  } catch (err) {
    logger.error("Failed to publish transaction to Kafka", err);
    throw err;
  }
}

async function disconnectProducer() {
  try {
    await producer.disconnect();
    logger.info("Kafka producer disconnected successfully");
  } catch (e) {
    logger.warn("Error disconnecting producer", e);
  }
}

module.exports = { initProducer, publishTransaction, disconnectProducer };
