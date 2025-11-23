import React, { useState, useEffect, useRef } from "react";
import {
  sendChatMessage,
  getBalance,
  getTransactions,
  getLoanInfo,
  initiateTransfer,
  completeTransfer
} from "./services/api";

function TransferModal({ isOpen, onClose, onSubmit }) {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");

  if (!isOpen) return null;

  return (
    <div style={modalStyles.overlay}>
      <div style={modalStyles.modal}>
        <h2 style={modalStyles.title}>💸 Transfer Money</h2>
        <input
          type="text"
          placeholder="Recipient name"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          style={modalStyles.input}
        />
        <input
          type="number"
          placeholder="Amount (₹)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={modalStyles.input}
        />
        <input
          type="password"
          placeholder="4-digit PIN"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          style={modalStyles.input}
        />
        <div style={modalStyles.actions}>
          <button
            style={{ ...modalStyles.button, background: "#10b981" }}
            onClick={() => onSubmit(recipient, amount, pin)}
          >
            Confirm
          </button>
          <button
            style={{ ...modalStyles.button, background: "#ef4444" }}
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

const modalStyles = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "rgba(0, 0, 0, 0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999
  },
  modal: {
    background: "white",
    borderRadius: "16px",
    padding: "24px",
    width: "350px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.2)"
  },
  title: {
    margin: 0,
    fontSize: "18px",
    fontWeight: "700",
    textAlign: "center"
  },
  input: {
    padding: "10px 12px",
    borderRadius: "10px",
    border: "1px solid #e5e7eb",
    fontSize: "14px"
  },
  actions: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: "8px"
  },
  button: {
    flex: 1,
    margin: "0 4px",
    padding: "10px 12px",
    border: "none",
    borderRadius: "10px",
    color: "white",
    fontWeight: 600,
    cursor: "pointer"
  }
};

function App() {
  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: "👋 Welcome to FinVoice AI! Please say 'I am [your username]' to login.",
      time: new Date().toLocaleTimeString()
    }
  ]);
  const [input, setInput] = useState("");
  const [username, setUsername] = useState("");
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loanInfo, setLoanInfo] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionId] = useState(`session_${Date.now()}`);
  const [currentLanguage, setCurrentLanguage] = useState("en");
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [maskNextInput, setMaskNextInput] = useState(false);
  const [maskType, setMaskType] = useState(""); // "password" or "pin"
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const addMessage = (from, text) => {
  let displayText = text;

  // Hide password and PIN
  if (from === "user" && (text.match(/^\d{4}$/) || text.includes("@") || text.toLowerCase().includes("password"))) {
    displayText = "****";
  }

  setMessages((prev) => [
    ...prev,
    {
      from,
      text: displayText,
      time: new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
      })
    }
  ]);
};

  const sortTxns = (txns) => {
    return (txns || []).slice().sort((a, b) => {
      const da = new Date(a.date).getTime();
      const db = new Date(b.date).getTime();
      return db - da;
    });
  };

  const loadUserData = async (user) => {
    try {
      const [balData, txnData, loanData] = await Promise.all([
        getBalance(user),
        getTransactions(user, 50),
        getLoanInfo(user)
      ]);
      setBalance(balData.balance);
      setTransactions(sortTxns(txnData.transactions || []));
      setLoanInfo(loanData.loan);
    } catch (err) {
      console.error("Error loading user data:", err);
    }
  };

const handleSend = async (overrideText) => {
  const messageText = (overrideText ?? input).trim();
  if (!messageText) return;

  addMessage("user", messageText);
  setInput("");

  try {
    const data = await sendChatMessage(messageText, sessionId, username);

    let shouldShowBotMessage = true;

    // 🧾 Hide chat message when showing transaction history
    if (data.transactions && data.reply && data.reply.startsWith("📜")) {
      shouldShowBotMessage = false;
    }

    // 🗣️ Speak and display bot message (if needed)
    if (shouldShowBotMessage && data.reply) {
      addMessage("bot", data.reply);
      if (typeof speak === "function") speak(data.reply);
    }

    // 🧩 Handle successful login or new account creation
    if (data.username) {
      setUsername(data.username);
      setIsAuthenticated(true);
      await loadUserData(data.username);
    }

    // 🟢 In case backend explicitly sends authenticated flag
    if (data.authenticated === true) {
      setIsAuthenticated(true);
      if (data.username) await loadUserData(data.username);
    }

    // 💰 Update balances
    if (data.balance !== undefined) setBalance(data.balance);

    if (data.newBalance !== undefined) {
      setBalance(data.newBalance);
      if (username || data.username) {
        await loadUserData(data.username || username);
      }
    }

    // 📜 Update transactions
    if (data.transactions) {
      setTransactions(data.transactions);
    }

    // 🌐 Update language
    if (data.language) {
      setCurrentLanguage(data.language);
    }
  } catch (err) {
    console.error("❌ Chat error:", err.message);

    // ⚠️ Show error only if truly disconnected
    if (err.message.includes("Failed to fetch") || err.message.includes("NetworkError")) {
      addMessage("bot", "⚠️ Unable to connect to server. Please check if backend is running.");
    }
  }
};




  const startListening = () => {
    const Recognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      alert("Speech recognition not supported. Please use Chrome browser.");
      return;
    }
    if (recognitionRef.current) recognitionRef.current.stop();

    const recognition = new Recognition();
    recognition.lang =
      currentLanguage === "hi"
        ? "hi-IN"
        : currentLanguage === "kn"
        ? "kn-IN"
        : "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      handleSend(transcript);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
    };

    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const quickAction = (action) => {
    handleSend(action);
  };

  const handleTransferSubmit = async (recipient, amount, pin) => {
  try {
    await initiateTransfer(username, amount, recipient);
    const res = await completeTransfer(username, amount, recipient, pin);
    if (res.message) addMessage("bot", res.message);
    if (res.newBalance !== undefined) setBalance(res.newBalance);
    if (res.transactions) {
      const sorted = [...res.transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
      setTransactions(sorted);
    }
    setShowTransferModal(false);
  } catch (err) {
    console.error(err);
    const msg = "⚠️ Transfer failed. Check details or PIN.";
    addMessage("bot", msg);
  }
};


  useEffect(() => {
    if (!isAuthenticated || !username) return;
    const interval = setInterval(async () => {
      try {
        const [balData, txnData] = await Promise.all([
          getBalance(username),
          getTransactions(username, 50)
        ]);
        setBalance(balData.balance);
        setTransactions(sortTxns(txnData.transactions || []));
      } catch (err) {
        console.warn("Auto-refresh skipped:", err.message);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [isAuthenticated, username]);

  return (
    <div style={styles.appWrapper}>
      <TransferModal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        onSubmit={handleTransferSubmit}
      />

      <header style={styles.topBar}>
        <div style={styles.brand}>
          <span style={styles.brandIcon}>🏦</span>
          <div>
            <div style={styles.brandTitle}>FinVoice AI</div>
            <div style={styles.brandSubtitle}>
              Smart Voice Banking • English • हिन्दी • ಕನ್ನಡ
            </div>
          </div>
        </div>

        <div style={styles.topRight}>
          <div style={styles.userSummary}>
            {isAuthenticated ? (
              <>
                <div style={styles.userWelcome}>
                  Welcome,{" "}
                  <span style={{ textTransform: "capitalize" }}>{username}</span>
                </div>
                <div style={styles.userStatus}>Premium Banking</div>
              </>
            ) : (
              <>
                <div style={styles.userWelcome}>Not logged in</div>
                <div style={styles.userStatus}>
                  Say: <b>"I am keerthi"</b>
                </div>
              </>
            )}
          </div>

          <div style={styles.voiceControls}>
            <button
              onClick={isListening ? stopListening : startListening}
              style={{
                ...styles.iconButton,
                backgroundColor: isListening ? "#f59e0b" : "#3b82f6",
                animation: isListening ? "pulse 1.5s infinite" : "none"
              }}
              title={isListening ? "Stop listening" : "Start voice input (mic on)"}
            >
              {isListening ? "⏹️" : "🎙️"}
            </button>
          </div>
        </div>
      </header>

      <div style={styles.mainLayout}>
        <div style={styles.dashboardColumn}>
          <div style={styles.card}>
            <div style={styles.cardHeader}>
              <span style={styles.cardTitle}>Account Overview</span>
              {isAuthenticated && <span style={styles.badge}>✓ Active</span>}
            </div>

            {isAuthenticated ? (
              <>
                <div style={styles.accountRow}>
                  <div>
                    <div style={styles.accountName}>
                      {username.charAt(0).toUpperCase() + username.slice(1)}
                    </div>
                    <div style={styles.accountType}>Savings Account</div>
                  </div>
                </div>

                <div style={styles.balancePanel}>
                  <div style={styles.balanceLabel}>Available Balance</div>
                  <div style={styles.balanceValue}>
                    ₹{balance !== null ? balance.toLocaleString("en-IN") : "---"}
                  </div>
                  <button onClick={() => quickAction("check my balance")} style={styles.smallButton}>
                    🔄 Refresh Balance
                  </button>
                </div>
              </>
            ) : (
              <div style={styles.loginPrompt}>
                <p style={styles.loginText}>🔐 Please login to view account details.</p>
                <p style={styles.loginHint}>Say or type: "I am keerthi"</p>
              </div>
            )}
          </div>

          {isAuthenticated && (
            <div style={styles.card}>
              <div style={styles.cardHeader}>
                <span style={styles.cardTitle}>Recent Transactions</span>
                <button style={styles.linkButton} onClick={() => quickAction("show transaction history")}>
                  View latest
                </button>
              </div>

              {transactions && transactions.length > 0 ? (
                <div style={styles.tableWrapper}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>Date</th>
                        <th style={styles.th}>Description</th>
                        <th style={styles.th}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.slice(0, 6).map((txn, idx) => (
                        <tr key={idx}>
                          <td style={styles.td}>{txn.date}</td>
                          <td style={styles.td}>{txn.desc}</td>
                          <td style={{ ...styles.td, ...styles.tdAmount, color: txn.amount > 0 ? "#10b981" : "#ef4444" }}>
                            {txn.amount > 0 ? "+" : "-"}₹{Math.abs(txn.amount).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={styles.emptyState}>No transactions yet. Try saying "Show transactions".</div>
              )}
            </div>
          )}

          {isAuthenticated && loanInfo && (
            <div style={styles.card}>
              <div style={styles.cardHeader}>
                <span style={styles.cardTitle}>Loan Information</span>
              </div>
              <div style={styles.loanGrid}>
                <div style={styles.loanRow}>
                  <span>Type</span>
                  <span style={styles.loanValue}>{loanInfo.type}</span>
                </div>
                <div style={styles.loanRow}>
                  <span>Interest</span>
                  <span style={styles.loanValue}>{loanInfo.interestRate}%</span>
                </div>
                <div style={styles.loanRow}>
                  <span>Due Amount</span>
                  <span style={{ ...styles.loanValue, color: "#ef4444", fontWeight: 700 }}>
                    ₹{loanInfo.dueAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          )}

          {isAuthenticated && (
            <div style={styles.card}>
              <div style={styles.cardHeader}>
                <span style={styles.cardTitle}>Quick Actions</span>
              </div>
              <div style={styles.actionsGrid}>
                <button style={styles.actionTile} onClick={() => quickAction("check my balance")}>
                  <div style={styles.actionIcon}>💰</div>
                  <div style={styles.actionLabel}>Check Balance</div>
                </button>
                <button style={styles.actionTile} onClick={() => quickAction("show transactions")}>
                  <div style={styles.actionIcon}>📜</div>
                  <div style={styles.actionLabel}>View History</div>
                </button>
                <button
  style={styles.actionTile}
  onClick={async () => {
    try {
      if (!username) return;
      const res = await getLoanInfo(username);
      if (res && res.loan) {
        setLoanInfo(res.loan);
        addMessage("bot", `🏦 ${res.loan.type} with ${res.loan.interestRate}% interest. Due: ₹${res.loan.dueAmount}`);
      } else {
        addMessage("bot", "No active loans found.");
      }
    } catch (err) {
      console.error("Error fetching loan info:", err);
      addMessage("bot", "⚠️ Unable to fetch loan details right now.");
    }
  }}
>
  <div style={styles.actionIcon}>🏦</div>
  <div style={styles.actionLabel}>Loan Details</div>
</button>


                <button style={styles.actionTile} onClick={() => setShowTransferModal(true)}>
                  <div style={styles.actionIcon}>💸</div>
                  <div style={styles.actionLabel}>Transfer Money</div>
                </button>
              </div>
            </div>
          )}
        </div>

        <div style={styles.chatColumn}>
          <div style={styles.chatCard}>
            <div style={styles.messagesArea}>
              {messages.map((msg, idx) => (
                <div key={idx} style={{ ...styles.messageRow, justifyContent: msg.from === "user" ? "flex-end" : "flex-start" }}>
                  <div style={{ ...styles.messageBubble, ...(msg.from === "user" ? styles.userBubble : styles.botBubble) }}>
                    <div style={styles.messageText}>{msg.text}</div>
                    <div style={styles.messageTime}>{msg.time}</div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <div style={styles.inputBar}>
              <input
                type="text"
                placeholder={currentLanguage === "hi" ? "यहाँ लिखें या माइक्रोफ़ोन से बोलें..." : currentLanguage === "kn" ? "ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮೈಕ್‌ನಿಂದ ಮಾತನಾಡಿ..." : "Type your message or use the mic..."}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                style={styles.input}
                disabled={isListening}
              />
              <button onClick={() => handleSend()} style={styles.sendButton} disabled={!input.trim() || isListening}>
                ➤
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.05); opacity: 0.8; }
        }
      `}</style>
    </div>
  );
}

const styles = {
  appWrapper: {
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    background: "linear-gradient(120deg, rgba(102,126,234,0.9), rgba(118,75,162,0.9))",
    fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
    overflow: "hidden"
  },
  topBar: {
    height: "72px",
    padding: "0 32px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    color: "white",
    flexShrink: 0
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "12px"
  },
  brandIcon: {
    fontSize: "32px"
  },
  brandTitle: {
    fontSize: "22px",
    fontWeight: 700
  },
  brandSubtitle: {
    fontSize: "12px",
    opacity: 0.9
  },
  topRight: {
    display: "flex",
    alignItems: "center",
    gap: "20px"
  },
  userSummary: {
    textAlign: "right"
  },
  userWelcome: {
    fontSize: "14px",
    fontWeight: 600
  },
  userStatus: {
    fontSize: "12px",
    opacity: 0.9
  },
  voiceControls: {
    display: "flex",
    gap: "10px"
  },
  iconButton: {
    width: "44px",
    height: "44px",
    borderRadius: "12px",
    border: "none",
    color: "white",
    fontSize: "20px",
    cursor: "pointer",
    boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "transform 0.15s ease, box-shadow 0.15s ease"
  },
  mainLayout: {
    flex: 1,
    display: "flex",
    padding: "16px 24px 24px 24px",
    gap: "16px",
    boxSizing: "border-box",
    overflow: "hidden"
  },
  dashboardColumn: {
    flex: 1.2,
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    overflowY: "auto",
    paddingRight: "4px"
  },
  chatColumn: {
    flex: 1,
    display: "flex"
  },
  chatCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: "24px",
    boxShadow: "0 18px 40px rgba(0,0,0,0.2)",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden"
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: "20px",
    padding: "18px 20px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.12)",
    border: "1px solid rgba(229,231,235,0.9)"
  },
  cardHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "12px"
  },
  cardTitle: {
    fontSize: "15px",
    fontWeight: 700,
    color: "#111827"
  },
  badge: {
    fontSize: "11px",
    padding: "4px 10px",
    borderRadius: "999px",
    backgroundColor: "#d1fae5",
    color: "#065f46",
    fontWeight: 600
  },
  accountRow: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "14px"
  },
  accountName: {
    fontSize: "19px",
    fontWeight: 700,
    color: "#111827",
    textTransform: "capitalize"
  },
  accountType: {
    fontSize: "13px",
    color: "#6b7280",
    marginTop: "2px"
  },
  balancePanel: {
    marginTop: "8px",
    padding: "18px",
    borderRadius: "16px",
    background: "linear-gradient(135deg, rgba(102,126,234,1), rgba(118,75,162,1))",
    color: "white"
  },
  balanceLabel: {
    fontSize: "12px",
    opacity: 0.9,
    marginBottom: "6px"
  },
  balanceValue: {
    fontSize: "30px",
    fontWeight: 800,
    letterSpacing: "-0.5px",
    marginBottom: "12px"
  },
  smallButton: {
    padding: "8px 12px",
    fontSize: "12px",
    borderRadius: "999px",
    border: "none",
    backgroundColor: "rgba(255,255,255,0.18)",
    color: "white",
    cursor: "pointer",
    fontWeight: 500
  },
  loginPrompt: {
    padding: "16px",
    textAlign: "center"
  },
  loginText: {
    margin: 0,
    fontSize: "14px",
    color: "#374151",
    fontWeight: 600
  },
  loginHint: {
    marginTop: "6px",
    fontSize: "12px",
    color: "#6b7280"
  },
  linkButton: {
    border: "none",
    background: "none",
    color: "#3b82f6",
    fontSize: "12px",
    cursor: "pointer",
    fontWeight: 600
  },
  tableWrapper: {
    marginTop: "8px",
    borderRadius: "12px",
    overflow: "hidden",
    border: "1px solid #e5e7eb"
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "13px"
  },
  th: {
    textAlign: "left",
    padding: "10px 12px",
    backgroundColor: "#f3f4f6",
    color: "#6b7280",
    fontWeight: 600,
    borderBottom: "1px solid #e5e7eb"
  },
  td: {
    padding: "9px 12px",
    borderBottom: "1px solid #e5e7eb",
    color: "#374151"
  },
  tdAmount: {
    textAlign: "right",
    fontWeight: 700,
    whiteSpace: "nowrap"
  },
  emptyState: {
    padding: "12px",
    fontSize: "13px",
    color: "#9ca3af"
  },
  loanGrid: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    marginTop: "6px"
  },
  loanRow: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "13px",
    color: "#4b5563"
  },
  loanValue: {
    fontWeight: 600,
    color: "#111827"
  },
  actionsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "10px",
    marginTop: "6px"
  },
  actionTile: {
    borderRadius: "14px",
    border: "none",
    padding: "14px 10px",
    background: "linear-gradient(135deg, #f3f4f6, #e5e7eb)",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
    boxShadow: "0 4px 10px rgba(0,0,0,0.08)",
    fontFamily: "inherit"
  },
  actionIcon: {
    fontSize: "22px"
  },
  actionLabel: {
    fontSize: "12px",
    fontWeight: 600,
    color: "#374151"
  },
  messagesArea: {
    flex: 1,
    padding: "18px",
    backgroundColor: "#f9fafb",
    overflowY: "auto"
  },
  messageRow: {
    display: "flex",
    marginBottom: "12px"
  },
  messageBubble: {
    maxWidth: "75%",
    borderRadius: "18px",
    padding: "10px 14px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
    fontSize: "14px"
  },
  userBubble: {
    background: "linear-gradient(135deg, #667eea, #764ba2)",
    color: "white"
  },
  botBubble: {
    backgroundColor: "#ffffff",
    color: "#111827",
    border: "1px solid #e5e7eb"
  },
  messageText: {
    whiteSpace: "pre-wrap",
    lineHeight: 1.5
  },
  messageTime: {
    fontSize: "11px",
    opacity: 0.6,
    marginTop: "4px"
  },
  inputBar: {
    display: "flex",
    padding: "14px 16px",
    borderTop: "1px solid #e5e7eb",
    backgroundColor: "#ffffff",
    gap: "10px",
    flexShrink: 0
  },
  input: {
    flex: 1,
    padding: "12px 14px",
    borderRadius: "14px",
    border: "2px solid #e5e7eb",
    outline: "none",
    fontSize: "14px",
    fontFamily: "inherit"
  },
  sendButton: {
    padding: "0 18px",
    borderRadius: "14px",
    border: "none",
    background: "linear-gradient(135deg, #667eea, #764ba2)",
    color: "white",
    fontSize: "18px",
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 6px 14px rgba(102,126,234,0.4)"
  }
};

export default App;
