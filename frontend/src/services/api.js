const BASE_URL = "http://localhost:8000/api";

export async function sendChatMessage(message, sessionId, username) {
  const res = await fetch(`${BASE_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, sessionId, username })
  });
  return res.json();
}

export async function getBalance(username) {
  const res = await fetch(`${BASE_URL}/banking/balance/${username}`);
  return res.json();
}

export async function getTransactions(username, limit = 5) {
  const res = await fetch(
    `${BASE_URL}/banking/transactions/${username}?limit=${limit}`
  );
  return res.json();
}

export async function getLoanInfo(username) {
  const res = await fetch(`${BASE_URL}/banking/loan/${username}`);
  return res.json();
}

export async function initiateTransfer(username, amount, recipient) {
  const res = await fetch(`${BASE_URL}/banking/transfer/initiate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, amount, recipient }),
  });
  return res.json();
}

export async function completeTransfer(username, amount, recipient, pin) {
  const res = await fetch(`${BASE_URL}/banking/transfer/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, amount, recipient, pin }),
  });
  return res.json();
}
