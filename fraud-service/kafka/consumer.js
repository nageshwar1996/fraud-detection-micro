const { Kafka } = require("kafkajs");
const logger = require("../utils/logger");
const fraudService = require("../services/fraudService");

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || "fraud-service",
  brokers: process.env.KAFKA_BROKERS.split(',').map(b => b.trim()) || ["localhost:9092"]
});

const consumer = kafka.consumer({
  groupId: process.env.KAFKA_GROUP_ID || "fraud-consumer",
  retry: {
    initialRetryTime: 100,
    retries: 8
  }
});

async function startConsumer() {
  let retryCount = 0;
  const maxRetries = 5;
  
  while (retryCount < maxRetries) {
    try {
      await consumer.connect();
      logger.info("Kafka consumer connected successfully");
      
      await consumer.subscribe({ 
        topic: process.env.KAFKA_TOPIC || "transactions", 
        fromBeginning: false 
      });

      await consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
          try {
            const tx = JSON.parse(message.value.toString());
            console.log("tx", tx);
            await fraudService.processTransaction(tx);
            logger.info("Processed transaction", { transactionId: tx.transactionId });
          } catch (err) {
            logger.error("Error processing Kafka message", err);
            // implement retry/backoff here if needed
          }
        },
      });
      
      break; // Success, exit retry loop
    } catch (err) {
      retryCount++;
      logger.error(`Failed to start Kafka consumer (attempt ${retryCount}/${maxRetries})`, err);
      
      if (retryCount >= maxRetries) {
        logger.error("Max retries exceeded, exiting");
        throw err;
      }
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, 5000 * retryCount));
    }
  }

  process.on("SIGINT", async () => {
    logger.info("Disconnecting Kafka consumer...");
    try { 
      await consumer.disconnect(); 
      logger.info("Kafka consumer disconnected successfully");
    } catch (e) { 
      logger.warn("Consumer disconnect failed", e); 
    }
    process.exit(0);
  });
}

module.exports = startConsumer;
