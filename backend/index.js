const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 8000;


// ✅ FIXED CORS CONFIG


app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);


app.use(express.json());

// ------------------------- ROUTES -------------------------
const authRoutes = require("./routes/auth");
const bankingRoutes = require("./routes/banking");
const chatRoutes = require("./routes/chat");

app.use("/api/auth", authRoutes);
app.use("/api/banking", bankingRoutes); // ✅ added prefix to avoid overlap
app.use("/api/chat", chatRoutes);
 // ✅ added prefix for clarity

// ------------------------- HEALTH CHECK -------------------------
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "FinVoice AI backend running successfully 🚀",
    time: new Date().toISOString(),
  });
});

// ------------------------- ERROR HANDLER -------------------------
app.use((err, req, res, next) => {
  console.error("Backend Error:", err);
  res.status(500).json({ error: "Internal server error" });
});

// ------------------------- START SERVER -------------------------
app.listen(PORT, () => {
  console.log(`✅ FinVoice AI backend server running on port ${PORT}`);
  console.log(`🌐 Health check: http://localhost:${PORT}/api/health`);
});
