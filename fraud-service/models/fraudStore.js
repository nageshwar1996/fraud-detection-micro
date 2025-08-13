const fs = require("fs");
const path = require("path");
const NodeCache = require("node-cache");

const DATA_FILE = path.join(__dirname, "../data/frauds.json");
const cache = new NodeCache({ stdTTL: 60 * 5, checkperiod: 120 }); // cache 5 mins
let frauds = [];

// Load from file initially
try {
  if (fs.existsSync(DATA_FILE)) {
    frauds = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) || [];
    cache.set("frauds", frauds);
  } else {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify([]));
    cache.set("frauds", []);
  }
} catch (e) {
  console.error("Could not load fraud store file, starting fresh", e);
  frauds = [];
  cache.set("frauds", []);
}

function persist() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(frauds, null, 2));
  cache.set("frauds", frauds); // keep cache updated
}

module.exports = {
  addFraud(fraud) {
    frauds.push(fraud);
    persist();
  },

  getAllFrauds() {
    const cachedFrauds = cache.get("frauds");
    console.log("Cached Frauds", cachedFrauds);
    if (cachedFrauds) return cachedFrauds;

    // console.log("No cache found, reloading from file");
    // console.log("Frauds", frauds);
    // console.log("Cache Frauds", cache.get("frauds"));

    // If not in cache, reload from file
    try {
      const data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
      cache.set("frauds", data);
      return data;
    } catch (err) {
      console.error("Error reading fraud data:", err);
      return [];
    }
  },

  getFraudsByUser(userId) {
    const cachedFrauds = cache.get("frauds");
    const data = cachedFrauds || frauds;
    return data.filter((f) => f.userId === userId);
  },
};
