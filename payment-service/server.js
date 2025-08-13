require("dotenv").config();
const express = require("express");
const app = express();
const logger = require("./utils/logger");
const { initProducer, disconnectProducer } = require("./kafka/producer");

app.use(express.json());
app.use("/payments", require("./routes/paymentRoutes"));

app.get("/health", (req, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 4000;

initProducer()
  .then(() => {
    const server = app.listen(PORT, () => logger.info(`Payment service listening ${PORT}`));

    process.on("SIGINT", async () => {
      logger.info("Shutting down payment service...");
      await disconnectProducer();
      server.close(() => process.exit(0));
    });
  })
  .catch((err) => {
    logger.error("Could not start payment service", err);
    process.exit(1);
  });
