require("dotenv").config();

const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const businessRoutes = require("./routes/businessRoutes");
const adminRoutes = require("./routes/adminRoutes");

const errorHandler = require("./middlewares/errorHandler");
const { sendError, sendSuccess } = require("./utils/responseHelper");

const app = express();

const DEFAULT_CORS_ORIGINS = ["http://localhost:8081", "http://127.0.0.1:8081"];

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const activeAllowedOrigins =
  allowedOrigins.length > 0 ? allowedOrigins : DEFAULT_CORS_ORIGINS;

const corsOptions = {
  origin(origin, callback) {
    if (!origin || activeAllowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Origin not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(express.json());

app.get("/api/health", (req, res) => {
  return sendSuccess(res, { status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/business", businessRoutes);
app.use("/api/admin", adminRoutes);

app.use((req, res) => {
  return sendError(res, "Route not found", 404);
});

app.use(errorHandler);

module.exports = app;
