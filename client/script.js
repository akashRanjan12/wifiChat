/**
 * WiFi Chat Client - SIMPLE WORKING VERSION
 */

class WiFiChat {
  constructor() {
    this.ws = null;
    this.username = "";
    this.connected = false;
    this.reconnectAttempts = 0;

    this.init();
  }

  init() {
    console.log("📱 WiFi Chat Client Initialized");

    // Get DOM elements
    this.elements = {
      serverIp: document.getElementById("server-ip"),
      username: document.getElementById("username"),
      connectBtn: document.getElementById("connect-btn"),
      disconnectBtn: document.getElementById("disconnect-btn"),
      messageInput: document.getElementById("message-input"),
      sendBtn: document.getElementById("send-btn"),
      messages: document.getElementById("messages-container"),
      usersList: document.getElementById("users-list"),
      status: document.getElementById("connection-status"),
    };

    // Set default IP (YOUR CURRENT IP)
    this.elements.serverIp.value = "10.232.89.10";

    // Set up event listeners
    this.setupEvents();
  }

  setupEvents() {
    const self = this;

    // Connect button
    this.elements.connectBtn.addEventListener("click", function () {
      self.connect();
    });

    // Disconnect button
    this.elements.disconnectBtn.addEventListener("click", function () {
      self.disconnect();
    });

    // Send button
    this.elements.sendBtn.addEventListener("click", function () {
      self.sendMessage();
    });

    // Enter key to send
    this.elements.messageInput.addEventListener("keypress", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        self.sendMessage();
      }
    });
  }

  connect() {
    const ip = this.elements.serverIp.value.trim();
    this.username = this.elements.username.value.trim();

    if (!ip) {
      this.showMessage("⚠️ Please enter server IP", "system");
      return;
    }

    if (!this.username) {
      this.showMessage("⚠️ Please enter your name", "system");
      return;
    }

    // Create WebSocket connection
    const wsUrl = `ws://${ip}:8765`;
    console.log(`🔗 Connecting to: ${wsUrl}`);

    this.updateStatus("Connecting...", "connecting");

    try {
      this.ws = new WebSocket(wsUrl);
      this.setupWebSocketHandlers();
    } catch (error) {
      console.error("❌ Connection error:", error);
      this.showMessage(`Connection error: ${error.message}`, "system");
      this.updateStatus("Failed", "offline");
    }
  }

  setupWebSocketHandlers() {
    const self = this;

    this.ws.onopen = function () {
      console.log("✅ WebSocket connected successfully!");
      self.connected = true;
      self.reconnectAttempts = 0;
      self.updateStatus("Connected", "online");

      // Send join message
      self.ws.send(
        JSON.stringify({
          type: "join",
          username: self.username,
        }),
      );

      // Enable chat interface
      self.elements.messageInput.disabled = false;
      self.elements.sendBtn.disabled = false;
      self.elements.connectBtn.disabled = true;
      self.elements.disconnectBtn.disabled = false;

      self.showMessage("✅ Connected to chat server!", "system");
      self.elements.messageInput.focus();
    };

    this.ws.onmessage = function (event) {
      console.log("📩 Received:", event.data);

      try {
        const data = JSON.parse(event.data);
        self.handleServerMessage(data);
      } catch (error) {
        console.error("❌ Error parsing message:", error);
      }
    };

    this.ws.onclose = function (event) {
      console.log("📤 WebSocket closed:", event.code, event.reason);
      self.handleDisconnection();
    };

    this.ws.onerror = function (error) {
      console.error("❌ WebSocket error:", error);
      self.updateStatus("Error", "offline");
      self.showMessage("❌ Connection error. Check server IP.", "system");
    };
  }

  handleServerMessage(data) {
    switch (data.type) {
      case "message":
        this.showMessage(data.content, "chat", data.username);
        break;

      case "system":
        this.showMessage(data.content, "system");
        if (data.users) {
          this.updateUsersList(data.users);
        }
        break;
    }
  }

  sendMessage() {
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.showMessage("⚠️ Not connected to server", "system");
      return;
    }

    const message = this.elements.messageInput.value.trim();
    if (!message) return;

    try {
      this.ws.send(
        JSON.stringify({
          type: "message",
          content: message,
        }),
      );

      // Show message locally immediately
      this.showMessage(message, "chat", "You");

      // Clear input
      this.elements.messageInput.value = "";
      this.elements.messageInput.focus();
    } catch (error) {
      console.error("❌ Error sending message:", error);
      this.showMessage("❌ Failed to send message", "system");
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.handleDisconnection();
  }

  handleDisconnection() {
    this.connected = false;
    this.updateStatus("Disconnected", "offline");

    // Disable chat interface
    this.elements.messageInput.disabled = true;
    this.elements.sendBtn.disabled = true;
    this.elements.connectBtn.disabled = false;
    this.elements.disconnectBtn.disabled = true;

    this.showMessage("⚠️ Disconnected from server", "system");
    this.updateUsersList([]);
  }

  showMessage(content, type, sender = "") {
    const messageDiv = document.createElement("div");

    if (type === "system") {
      messageDiv.className = "system-message";
      messageDiv.textContent = content;
    } else if (type === "chat") {
      messageDiv.className = "message " + (sender === "You" ? "own" : "other");

      const time = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      messageDiv.innerHTML = `
                <div class="message-content">
                    <div class="message-header">
                        <span class="message-sender">${sender}</span>
                        <span class="message-time">${time}</span>
                    </div>
                    <div class="message-text">${this.escapeHtml(content)}</div>
                </div>
            `;
    }

    this.elements.messages.appendChild(messageDiv);
    this.scrollToBottom();
  }

  updateUsersList(users) {
    const usersList = this.elements.usersList;
    usersList.innerHTML = "";

    if (!users || users.length === 0) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "No users online";
      usersList.appendChild(li);
    } else {
      users.forEach((user) => {
        const li = document.createElement("li");
        li.innerHTML = `<i class="fas fa-user"></i> ${user}`;
        usersList.appendChild(li);
      });
    }
  }

  updateStatus(text, status) {
    const statusEl = this.elements.status;
    statusEl.innerHTML = `<i class="fas fa-circle ${status}"></i> ${text}`;
  }

  scrollToBottom() {
    this.elements.messages.scrollTop = this.elements.messages.scrollHeight;
  }

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }
}

// Start the chat when page loads
window.addEventListener("DOMContentLoaded", function () {
  window.chatApp = new WiFiChat();
  console.log("🚀 WiFi Chat ready!");
});
