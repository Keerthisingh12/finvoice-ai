// backend/nlp/entities.js - Entity Extraction

// ---------------------------
// AMOUNT EXTRACTION
// ---------------------------
function extractAmount(text) {
  if (!text) return null;
  
  // Match rupees symbol or number followed by rupees/rs
  const patterns = [
    /rupees?\s*(\d+)/i,
    /rs\.?\s*(\d+)/i,
    /₹\s*(\d+)/,
    /\b(\d+)\s*rupees?\b/i,
    /\b(\d+)\s*rs\b/i,
    /\b(\d{1,7})\b/ // Fallback: any number
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const amount = parseInt(match[1] || match[0]);
      if (!isNaN(amount) && amount > 0) {
        return amount;
      }
    }
  }
  
  return null;
}

// ---------------------------
// NAME EXTRACTION
// ---------------------------
function extractName(text) {
  if (!text) return null;

  // English patterns
  const englishPatterns = [
    /\b(?:to|pay|send\s+to|transfer\s+to)\s+([A-Z][a-z]+)/i,
    /\b([A-Z][a-z]+)\s+ko\b/i, // Hindi: "Rohan ko"
    /\bko\s+([A-Z][a-z]+)/i
  ];

  for (const pattern of englishPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      return match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
    }
  }

  // Fallback: find capitalized word
  const capitalizedWord = text.match(/\b([A-Z][a-z]{2,})\b/);
  if (capitalizedWord) {
    return capitalizedWord[1];
  }

  return null;
}

// ---------------------------
// DATE EXTRACTION
// ---------------------------
function extractDate(text) {
  if (!text) return null;

  // ISO format: YYYY-MM-DD
  const isoMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  // Today
  if (/\btoday\b/i.test(text)) {
    return new Date().toISOString().split("T")[0];
  }

  // Yesterday
  if (/\byesterday\b/i.test(text)) {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    return date.toISOString().split("T")[0];
  }

  // Last week
  if (/\blast\s+week\b/i.test(text)) {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return date.toISOString().split("T")[0];
  }

  return null;
}

// ---------------------------
// PIN EXTRACTION
// ---------------------------
function extractPin(text) {
  if (!text) return null;

  // Common PIN patterns
  const patterns = [
    /\bpin\s+is\s+(\d{4})\b/i,
    /\bpin\s*:?\s*(\d{4})\b/i,
    /\bmy\s+pin\s+is\s+(\d{4})\b/i,
    /\buse\s+pin\s+(\d{4})\b/i,
    /\bvia\s+pin\s+(\d{4})\b/i,
    /\b(\d{4})\b/ // Fallback: any 4-digit number
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
}

// ---------------------------
// OTP EXTRACTION
// ---------------------------
function extractOTP(text) {
  if (!text) return null;

  // OTP is typically 4-6 digits
  const patterns = [
    /\botp\s+is\s+(\d{4,6})\b/i,
    /\botp\s*:?\s*(\d{4,6})\b/i,
    /\bcode\s+is\s+(\d{4,6})\b/i,
    /\b(\d{6})\b/, // 6-digit number
    /\b(\d{4})\b/  // 4-digit number
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
}

module.exports = { 
  extractAmount, 
  extractName, 
  extractDate, 
  extractPin,
  extractOTP
};