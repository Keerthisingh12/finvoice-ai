// backend/nlp/intent.js - Multi-language Intent Detection

const intentRules = [
  { 
    intent: 'balance', 
    keywords: {
      en: ['balance', 'money left', 'how much', 'savings', 'available', 'check balance', 'my balance'],
      hi: ['बैलेंस', 'पैसा', 'कितना', 'balance check', 'kitna paisa', 'mere account'],
      kn: ['ಬ್ಯಾಲೆನ್ಸ್', 'ಹಣ', 'ಎಷ್ಟು', 'balance', 'nanna balance']
    }
  },
  { 
    intent: 'transfer', 
    keywords: {
      en: ['transfer', 'send', 'pay', 'pay to', 'send to', 'transfer money', 'send money'],
      hi: ['भेजो', 'भेज', 'transfer', 'send', 'pay', 'ko bhejo', 'paisa bhejo'],
      kn: ['ಕಳುಹಿಸು', 'ಕಳಿಸು', 'transfer', 'send', 'pay', 'hana kaluhisu']
    }
  },
  { 
    intent: 'history', 
    keywords: {
      en: ['history', 'transactions', 'transaction', 'last transactions', 'recent', 'statement', 'show transactions'],
      hi: ['history', 'transaction', 'lenden', 'पिछले', 'statement'],
      kn: ['history', 'transaction', 'ವಹಿವಾಟು', 'statement']
    }
  },
  { 
    intent: 'loan_info', 
    keywords: {
      en: ['loan', 'interest', 'emi', 'interest rate', 'loan rate', 'loan status', 'my loan'],
      hi: ['loan', 'कर्ज', 'कर्जा', 'emi', 'interest', 'byaj'],
      kn: ['loan', 'ಸಾಲ', 'emi', 'interest', 'byaj']
    }
  },
  { 
    intent: 'reminder', 
    keywords: {
      en: ['remind', 'reminder', 'alert', 'notify', 'set reminder'],
      hi: ['याद', 'reminder', 'alert', 'yaad dilana'],
      kn: ['reminder', 'alert', 'nenapu']
    }
  },
  { 
    intent: 'otp', 
    keywords: {
      en: ['otp', 'one time password', 'send otp', 'get otp'],
      hi: ['otp', 'one time password', 'otp bhejo'],
      kn: ['otp', 'one time password']
    }
  },
  {
    intent: 'greeting',
    keywords: {
      en: ['hello', 'hi', 'hey', 'good morning', 'good evening', 'namaste'],
      hi: ['नमस्ते', 'हेलो', 'हाय', 'namaste', 'hello'],
      kn: ['ನಮಸ್ಕಾರ', 'hello', 'hi', 'namaskara']
    }
  },
  {
    intent: 'help',
    keywords: {
      en: ['help', 'what can you do', 'how to use', 'commands', 'guide'],
      hi: ['help', 'मदद', 'kaise use kare', 'madad'],
      kn: ['help', 'ಸಹಾಯ', 'sahaya', 'use madodu hege']
    }
  }
];

function detectIntent(text) {
  if (!text) return { intent: 'unknown', score: 0 };
  
  const normalizedText = text.toLowerCase().trim();
  
  // Check each intent rule
  for (const rule of intentRules) {
    // Check all language keywords
    const allKeywords = [
      ...(rule.keywords.en || []),
      ...(rule.keywords.hi || []),
      ...(rule.keywords.kn || [])
    ];
    
    for (const keyword of allKeywords) {
      if (normalizedText.includes(keyword.toLowerCase())) {
        return { intent: rule.intent, score: 0.9 };
      }
    }
  }
  
  // Heuristic: If message has number + transfer keywords
  if (/\b\d{3,}\b/.test(normalizedText) && 
      /\b(transfer|send|pay|bhejo|भेजो|ಕಳುಹಿಸು)\b/i.test(normalizedText)) {
    return { intent: 'transfer', score: 0.7 };
  }
  
  // Unknown intent
  return { intent: 'unknown', score: 0.0 };
}

module.exports = { detectIntent };