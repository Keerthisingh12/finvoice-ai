const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const dataPath = path.join(__dirname, "../data/mock.json");
let mockData = JSON.parse(fs.readFileSync(dataPath, "utf8"));

function saveData() {
  fs.writeFileSync(dataPath, JSON.stringify(mockData, null, 2));
}

const otpStore = {};

router.post("/verify-pin", (req, res) => {
  const { username, pin } = req.body;
  const user = mockData.users[username];
  if (!user) return res.status(404).json({ error: "User not found" });
  if (pin !== user.pin) return res.status(401).json({ error: "Invalid PIN" });
  return res.json({ message: "PIN verified successfully" });
});

router.post("/send-otp", (req, res) => {
  const { username } = req.body;
  const user = mockData.users[username];
  if (!user) return res.status(404).json({ error: "User not found" });
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  otpStore[username] = { otp, expires: Date.now() + 2 * 60 * 1000 };
  return res.json({
    message: `OTP sent to registered number for ${username}`,
    otp
  });
});

router.post("/verify-otp", (req, res) => {
  const { username, otp } = req.body;
  const record = otpStore[username];
  if (!record) return res.status(400).json({ error: "No OTP sent" });
  if (Date.now() > record.expires)
    return res.status(400).json({ error: "OTP expired" });
  if (record.otp !== otp)
    return res.status(401).json({ error: "Invalid OTP" });
  delete otpStore[username];
  return res.json({ message: "OTP verified successfully" });
});

router.post("/create-session", (req, res) => {
  const { username } = req.body;
  const user = mockData.users[username];
  if (!user) return res.status(404).json({ error: "User not found" });
  const sessionId = uuidv4();
  return res.json({ message: "Session created", sessionId });
});

module.exports = router;
