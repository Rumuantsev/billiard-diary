require("dotenv").config({ quiet: true });

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const toList = (value, fallback) =>
  (value || fallback)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

module.exports = {
  port: toNumber(process.env.PORT, 3000),
  corsOrigins: toList(
    process.env.CORS_ORIGIN,
    "http://localhost:3106,http://localhost:5173,http://127.0.0.1:3106,http://127.0.0.1:5173",
  ),
  jwt: {
    secret: process.env.JWT_SECRET || "local-development-secret-change-me",
    expiresIn: process.env.JWT_EXPIRES_IN || "1h",
  },
  db: {
    host: process.env.DB_HOST || "localhost",
    port: toNumber(process.env.DB_PORT, 5433),
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "postgres",
    database: process.env.DB_NAME || "billiard_diary",
  },
};
