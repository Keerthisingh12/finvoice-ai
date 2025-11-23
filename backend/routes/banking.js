const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");

const dataPath = path.join(__dirname, "../data/mock.json");
let mockData = JSON.parse(fs.readFileSync(dataPath, "utf8"));

function saveData() {
  fs.writeFileSync(dataPath, JSON.stringify(mockData, null, 2));
}

router.get("/balance", (req, res) => {
  const { username } = req.query;
  const user = mockData.users[username];
  if (!user) return res.status(404).json({ error: "User not found" });
  return res.json({ balance: user.balance });
});

router.get("/transactions", (req, res) => {
  const { username, limit } = req.query;
  const user = mockData.users[username];
  if (!user) return res.status(404).json({ error: "User not found" });
  const txns = user.transactions.slice(0, Number(limit) || 10);
  return res.json({ transactions: txns });
});

router.get("/loan-info", (req, res) => {
  const { username } = req.query;
  const user = mockData.users[username];
  if (!user) return res.status(404).json({ error: "User not found" });
  return res.json({ loan: user.loan });
});

router.post("/transfer/initiate", (req, res) => {
  const { username, amount, recipient } = req.body;
  const user = mockData.users[username];
  if (!user) return res.status(404).json({ error: "User not found" });
  if (!amount || !recipient)
    return res.status(400).json({ error: "Amount and recipient required" });
  return res.json({
    message: `Ready to transfer ₹${amount} to ${recipient}. Please confirm with PIN.`,
    pendingTransfer: { amount, recipient }
  });
});

router.post("/transfer/complete", (req, res) => {
  const { username, amount, recipient, pin } = req.body;
  const user = mockData.users[username];
  if (!user) return res.status(404).json({ error: "User not found" });
  if (pin !== user.pin) return res.status(401).json({ error: "Invalid PIN" });
  const amt = Number(amount);
  if (user.balance < amt)
    return res.status(400).json({ error: "Insufficient balance" });

  user.balance -= amt;
  user.transactions.unshift({
    date: new Date().toISOString().split("T")[0],
    desc: `Transfer to ${recipient}`,
    amount: -amt
  });
  saveData();

  return res.json({
    message: `✅ Transferred ₹${amt} to ${recipient}. New balance ₹${user.balance}`,
    newBalance: user.balance,
    transactions: user.transactions.slice(0, 5)
  });
});

module.exports = router;
