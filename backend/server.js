require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { initFirebase } = require("./src/config/firebase");
const { logEmailProvider } = require("./src/services/mail.service");
const authRoutes = require("./src/routes/auth.routes");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "House of Chilly API (Firebase)" });
});

app.get("/api/health", (_req, res) => {
  try {
    const { getAuth } = require("./src/config/firebase");
    getAuth();
    res.json({
      status: "ok",
      firebase: true,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: "error",
      firebase: false,
      msg: err.message,
    });
  }
});

app.use("/api/auth", authRoutes);

const start = async () => {
  try {
    initFirebase();
    logEmailProvider();

    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://0.0.0.0:${PORT}`);
      console.log(`Health check: http://127.0.0.1:${PORT}/api/health`);
      console.log("Keep this terminal open while testing the app.");
    });

    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(`Port ${PORT} is already in use. Stop the other process or change PORT in .env`);
      } else {
        console.error("Server error:", err.message);
      }
      process.exit(1);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

start();
