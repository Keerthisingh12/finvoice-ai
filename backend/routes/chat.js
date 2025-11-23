const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const { detectIntent } = require("../nlp/intent");
const { extractAmount, extractName, extractPin } = require("../nlp/entities");
const { getContext, setAwaiting, clearAwaiting, setTemp, getTemp } = require("../nlp/dialogManager");

const dataPath = path.join(__dirname, "../data/mock.json");
let mockData = JSON.parse(fs.readFileSync(dataPath, "utf8"));
function saveData() {
  fs.writeFileSync(dataPath, JSON.stringify(mockData, null, 2));
}

function detectLanguage(text) {
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn";
  return "en";
}

const responses = {
  welcome: {
    en: "👋 Welcome to FinVoice AI! Please tell me your username to continue.",
    hi: "👋 FinVoice AI में आपका स्वागत है! कृपया अपना यूज़रनेम बताएं।",
    kn: "👋 FinVoice AI ಗೆ ಸ್ವಾಗತ! ದಯವಿಟ್ಟು ನಿಮ್ಮ ಬಳಕೆದಾರ ಹೆಸರು ತಿಳಿಸಿ."
  },
  askPassword: {
    en: "🔑 Please enter your password.",
    hi: "🔑 कृपया अपना पासवर्ड दर्ज करें।",
    kn: "🔑 ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ."
  },
  wrongPassword: {
    en: "❌ Incorrect password. Please try again.",
    hi: "❌ गलत पासवर्ड। कृपया पुनः प्रयास करें।",
    kn: "❌ ತಪ್ಪು ಪಾಸ್‌ವರ್ಡ್. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
  },
  newUserWelcome: {
    en: "🆕 It looks like you are a new user. Would you like to create an account? (yes/no)",
    hi: "🆕 ऐसा लगता है कि आप नए उपयोगकर्ता हैं। क्या आप नया खाता बनाना चाहते हैं? (हाँ/नहीं)",
    kn: "🆕 ನೀವು ಹೊಸ ಬಳಕೆದಾರರಾಗಿದ್ದೀರಿ. ಹೊಸ ಖಾತೆ ಸೃಷ್ಟಿಸಬೇಕೆ? (ಹೌದು/ಇಲ್ಲ)"
  },
  askNewPassword: {
    en: "Please set a password for your new account.",
    hi: "कृपया अपने नए खाते के लिए पासवर्ड सेट करें।",
    kn: "ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೊಸ ಖಾತೆಗೆ ಪಾಸ್‌ವರ್ಡ್ ನಿಗದಿಪಡಿಸಿ."
  },
  askNewPin: {
    en: "Please set a 4-digit PIN for transactions.",
    hi: "कृपया लेन-देन के लिए 4-अंकीय PIN सेट करें।",
    kn: "ದಯವಿಟ್ಟು ವಹಿವಾಟುಗಳಿಗೆ 4 ಅಂಕೆಯ PIN ನಿಗದಿಪಡಿಸಿ."
  },
  askInitialBalance: {
    en: "Please enter your initial deposit amount (₹).",
    hi: "कृपया अपनी प्रारंभिक जमा राशि दर्ज करें (₹)।",
    kn: "ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪ್ರಾರಂಭಿಕ ಠೇವಣಿ ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ (₹)."
  },
  accountCreated: {
    en: "✅ Your new account has been created successfully!",
    hi: "✅ आपका नया खाता सफलतापूर्वक बनाया गया है!",
    kn: "✅ ನಿಮ್ಮ ಹೊಸ ಖಾತೆ ಯಶಸ್ವಿಯಾಗಿ ಸೃಷ್ಟಿಸಲಾಗಿದೆ!"
  },
  loginSuccess: {
    en: (name) => `✅ Welcome back, ${name}! How can I help you today?`,
    hi: (name) => `✅ वापसी पर स्वागत है, ${name}! मैं आपकी कैसे मदद कर सकता हूं?`,
    kn: (name) => `✅ ಮರಳಿ ಸ್ವಾಗತ, ${name}! ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?`
  },
  needLogin: {
    en: "🔐 Please login first. Say 'I am [your username]'",
    hi: "🔐 कृपया पहले लॉगिन करें। बोलें 'मैं [आपका नाम]'",
    kn: "🔐 ದಯವಿಟ್ಟು ಮೊದಲು ಲಾಗಿನ್ ಮಾಡಿ. 'ನಾನು [ನಿಮ್ಮ ಹೆಸರು]' ಎಂದು ಹೇಳಿ"
  },
  balance: {
    en: (bal) => `💰 Your current balance is ₹${bal}`,
    hi: (bal) => `💰 आपका वर्तमान बैलेंस ₹${bal} है।`,
    kn: (bal) => `💰 ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಬ್ಯಾಲೆನ್ಸ್ ₹${bal} ಇದೆ.`
  },
  insufficientBalance: {
    en: "❌ Insufficient balance!",
    hi: "❌ अपर्याप्त बैलेंस!",
    kn: "❌ ಬ್ಯಾಲೆನ್ಸ್ ಸಾಕಾಗಿಲ್ಲ!"
  },
  transferRequest: {
    en: (amt, rcpt) => `🔐 Ready to transfer ₹${amt} to ${rcpt}. Please enter your 4-digit PIN.`,
    hi: (amt, rcpt) => `🔐 ${rcpt} को ₹${amt} भेजने के लिए तैयार। कृपया अपना 4-अंकीय PIN दर्ज करें।`,
    kn: (amt, rcpt) => `🔐 ${rcpt} ಗೆ ₹${amt} ಕಳುಹಿಸಲು ಸಿದ್ಧವಾಗಿದೆ. ದಯವಿಟ್ಟು ನಿಮ್ಮ 4 ಅಂಕೆಯ PIN ನಮೂದಿಸಿ.`
  },
  transferSuccess: {
    en: (amt, rcpt, newBal) => `✅ Transferred ₹${amt} to ${rcpt}. New balance: ₹${newBal}`,
    hi: (amt, rcpt, newBal) => `✅ ₹${amt} सफलतापूर्वक ${rcpt} को भेजा गया। नया बैलेंस ₹${newBal} है।`,
    kn: (amt, rcpt, newBal) => `✅ ₹${amt} ಯಶಸ್ವಿಯಾಗಿ ${rcpt} ಗೆ ಕಳುಹಿಸಲಾಗಿದೆ. ಹೊಸ ಬ್ಯಾಲೆನ್ಸ್ ₹${newBal}`
  },
  incorrectPin: {
    en: "❌ Incorrect PIN. Transfer cancelled.",
    hi: "❌ गलत PIN। ट्रांसफर रद्द किया गया।",
    kn: "❌ ತಪ್ಪು PIN. ವರ್ಗಾವಣೆ ರದ್ದುಗೊಂಡಿದೆ."
  },
  transactions: {
    en: (txns) => `📜 Recent Transactions:\n${txns.map((t) => `${t.date}: ${t.desc} ₹${t.amount}`).join("\n")}`,
    hi: (txns) => `📜 हाल के लेन-देन:\n${txns.map((t) => `${t.date}: ${t.desc} ₹${t.amount}`).join("\n")}`,
    kn: (txns) => `📜 ಇತ್ತೀಚಿನ ವ್ಯವಹಾರಗಳು:\n${txns.map((t) => `${t.date}: ${t.desc} ₹${t.amount}`).join("\n")}`
  }
};

// MAIN ENDPOINT
router.post("/chat", async (req, res) => {
  const { message, sessionId = "guest", username } = req.body;
  if (!message) return res.json({ reply: "Please say something!" });

  const text = message.trim().toLowerCase();
  const lang = detectLanguage(message);
  const ctx = getContext(sessionId);

  if (username && mockData.users[username]) setTemp(sessionId, "currentUser", username);
  const currentUser = getTemp(sessionId, "currentUser");

  // Detect "I am <name>"
  const nameMatch = message.match(/(?:i am|my name is|this is|main|मैं|nanu|ನಾನು)\s+([A-Za-z\u0C80-\u0CFF]+)/i);

  if (nameMatch) {
    const name = nameMatch[1].toLowerCase();
    if (mockData.users[name]) {
      setTemp(sessionId, "loginUser", name);
      setAwaiting(sessionId, "password");
      return res.json({ reply: responses.askPassword[lang], language: lang });
    } else {
      setTemp(sessionId, "newUserName", name);
      setAwaiting(sessionId, "createConfirm");
      return res.json({ reply: responses.newUserWelcome[lang], language: lang });
    }
  }

  // Awaiting new user creation responses
  if (ctx.awaiting === "createConfirm") {
    if (/^(yes|ha|haan|ಹೌದು)/i.test(text)) {
      setAwaiting(sessionId, "newPassword");
      return res.json({ reply: responses.askNewPassword[lang], language: lang });
    } else {
      clearAwaiting(sessionId);
      return res.json({ reply: responses.welcome[lang], language: lang });
    }
  }

  if (ctx.awaiting === "newPassword") {
    setTemp(sessionId, "tempPassword", text);
    setAwaiting(sessionId, "newPin");
    return res.json({ reply: responses.askNewPin[lang], language: lang });
  }

  if (ctx.awaiting === "newPin") {
    const pin = extractPin(text);
    if (!pin) return res.json({ reply: "Please enter a valid 4-digit PIN.", language: lang });
    setTemp(sessionId, "tempPin", pin);
    setAwaiting(sessionId, "initialBalance");
    return res.json({ reply: responses.askInitialBalance[lang], language: lang });
  }

  if (ctx.awaiting === "initialBalance") {
    const amount = parseInt(text.replace(/[^0-9]/g, ""));
    if (isNaN(amount) || amount < 0)
      return res.json({ reply: "Please enter a valid amount.", language: lang });

    const name = getTemp(sessionId, "newUserName");
    const newUser = {
      accountNumber: Math.floor(Math.random() * 1e10).toString(),
      balance: amount,
      password: getTemp(sessionId, "tempPassword"),
      pin: getTemp(sessionId, "tempPin"),
      transactions: [],
      loan: { type: "None", interestRate: 0, dueAmount: 0 }
    };
    mockData.users[name] = newUser;
    saveData();
    clearAwaiting(sessionId);
    return res.json({
      reply: responses.accountCreated[lang],
      username: name,
      authenticated: true,
      balance: amount,
      language: lang
    });
  }

  // Awaiting login password
  if (ctx.awaiting === "password") {
    const user = mockData.users[getTemp(sessionId, "loginUser")];
    if (!user) return res.json({ reply: "❌ User not found.", language: lang });
    if (text === user.password) {
      clearAwaiting(sessionId);
      setTemp(sessionId, "currentUser", getTemp(sessionId, "loginUser"));
      const reply = responses.loginSuccess[lang](getTemp(sessionId, "loginUser"));
      return res.json({ reply, username: getTemp(sessionId, "loginUser"), language: lang });
    } else {
      return res.json({ reply: responses.wrongPassword[lang], language: lang });
    }
  }

  // Require login
  if (!currentUser) return res.json({ reply: responses.needLogin[lang], language: lang });
  const user = mockData.users[currentUser];

  // Awaiting PIN for transfer
  if (ctx.awaiting === "pin") {
    const pin = extractPin(text);
    if (!pin) return res.json({ reply: "Please provide a valid 4-digit PIN.", language: lang });
    if (pin !== user.pin) {
      clearAwaiting(sessionId);
      return res.json({ reply: responses.incorrectPin[lang], language: lang });
    }
    const transfer = getTemp(sessionId, "pendingTransfer");
    if (user.balance < transfer.amount) {
      clearAwaiting(sessionId);
      return res.json({ reply: responses.insufficientBalance[lang], language: lang });
    }

    user.balance -= transfer.amount;
    user.transactions.unshift({
  date: new Date().toISOString().split("T")[0],
  desc: `Transfer to ${transfer.recipient}`,
  amount: -transfer.amount
});

saveData();
clearAwaiting(sessionId);

// Sort transactions newest-first before sending
user.transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

const msg = responses.transferSuccess[lang](transfer.amount, transfer.recipient, user.balance);
return res.json({
  reply: msg,
  newBalance: user.balance,
  transactions: user.transactions,
  success: true,
  language: lang
});

  }

  // Intent handling
  const { intent } = detectIntent(text);
  switch (intent) {
    case "balance":
      return res.json({
        reply: responses.balance[lang](user.balance),
        balance: user.balance,
        language: lang
      });

    case "transfer":
      const amount = extractAmount(text);
      const recipient = extractName(text);
      if (!amount || !recipient) return res.json({ reply: "Please specify amount and recipient.", language: lang });
      setTemp(sessionId, "pendingTransfer", { amount, recipient });
      setAwaiting(sessionId, "pin");
      return res.json({
        reply: responses.transferRequest[lang](amount, recipient),
        awaitingPin: true,
        language: lang
      });

    case "history":
  const txns = user.transactions.slice(0, 5);
  return res.json({
    transactions: txns,
    reply: "",
    language: lang
  });


    default:
      return res.json({
        reply:
          lang === "hi"
            ? "कहें: 'बैलेंस बताओ' | '500 Rohan को भेजो' | 'लेन-देन दिखाओ'"
            : lang === "kn"
            ? "ಹೇಳಿ: 'ಬ್ಯಾಲೆನ್ಸ್ ಹೇಳು' | '500 Rohan ಗೆ ಕಳುಹಿಸು' | 'ವಹಿವಾಟು ತೋರಿಸು'"
            : "Try saying: 'Check balance' | 'Send 500 to Rohan' | 'Show transactions'",
        language: lang
      });
  }
});

module.exports = router;
