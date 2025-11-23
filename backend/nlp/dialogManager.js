// Simple in-memory conversation manager
const sessions = {}; // sessionId -> context

function getContext(sessionId) {
  if (!sessionId) sessionId = 'guest';
  if (!sessions[sessionId]) {
    sessions[sessionId] = { lastIntent: null, awaiting: null, temp: {} };
  }
  return sessions[sessionId];
}

function setLastIntent(sessionId, intent) {
  const ctx = getContext(sessionId);
  ctx.lastIntent = intent;
}

function setAwaiting(sessionId, key) {
  const ctx = getContext(sessionId);
  ctx.awaiting = key;
}

function clearAwaiting(sessionId) {
  const ctx = getContext(sessionId);
  ctx.awaiting = null;
}

function setTemp(sessionId, key, value) {
  const ctx = getContext(sessionId);
  ctx.temp[key] = value;
}

function getTemp(sessionId, key) {
  const ctx = getContext(sessionId);
  return ctx.temp[key];
}

module.exports = { getContext, setLastIntent, setAwaiting, clearAwaiting, setTemp, getTemp };
