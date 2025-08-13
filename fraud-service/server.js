require("dotenv").config();
const express = require("express");
const logger = require("./utils/logger");
const startConsumer = require("./kafka/consumer");

const app = express();
app.use(express.json());
app.use("/frauds", require("./routes/fraudRoutes"));

app.get("/health", (req, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => logger.info(`Fraud service listening on ${PORT}`));

startConsumer().catch((err) => {
  logger.error("Failed to start Kafka consumer", err);
  process.exit(1);
});

process.on("SIGINT", async () => {
  logger.info("Shutting down fraud service");
  server.close(() => process.exit(0));
});
