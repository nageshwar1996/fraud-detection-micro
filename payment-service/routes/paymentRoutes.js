const express = require("express");
const { v4: uuidv4 } = require("uuid");
const router = express.Router();
const { publishTransaction } = require("../kafka/producer");
const logger = require("../utils/logger");
const Joi = require("joi");

// Joi validation schema
const chargeSchema = Joi.object({
  userId: Joi.string().trim().required().messages({
    "string.empty": "User ID is required",
    "any.required": "User ID is required",
  }),
  amount: Joi.number().positive().required().messages({
    "number.base": "Amount must be a number",
    "number.positive": "Amount must be greater than zero",
    "any.required": "Amount is required",
  }),
  location: Joi.string().trim().optional(),
});

// example POST: /payments/charge
// body: { userId, amount, location }
router.post("/charge", async (req, res) => {
  console.log("req.body", req.body);
  try {
    // Validate request body
    const { error, value } = chargeSchema.validate(req.body);
    if (error) {
      return res
        .status(400)
        .json({ status: false, message: error.details[0].message });
    }
    const { userId, amount, location } = value;

    // Simulate successful deduction
    const transaction = {
      transactionId: `txn_${uuidv4()}`,
      userId,
      amount: Number(amount),
      location: location || "USA",
      timestamp: new Date().toISOString(),
    };

    // publish to Kafka
    await publishTransaction(transaction);

    // respond to caller (payment service)
    res
      .status(201)
      .json({ status: true, message: "Payment deducted", data: transaction });
  } catch (err) {
    logger.error("Charge error", err);
    res.status(500).json({ status: false, message: err.message });
  }
});

module.exports = router;
