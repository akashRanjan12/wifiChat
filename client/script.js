/**
 * WiFi Chat Client - Enhanced Version
 */

class WiFiChat {
  constructor() {
    this.ws = null;
    this.username = "";
    this.connected = false;
    this.reconnectAttempts = 0;
    this.messageCount = 0;
    this.connectionStartTime = null;
    this.connectionTimer = null;
    this.typingTimeout = null;
    this.usersTyping = new Set();

    this.init();
  }

  init() {
    console.log("📱 WiFi Chat Client Enhanced Initialized");

    // Hide loading screen after a delay
    setTimeout(() => {
      const loadingOverlay = document.getElementById("loading-overlay");
      loadingOverlay.classList.add("hidden");
      setTimeout(() => {
        loadingOverlay.style.display = "none";
      }, 500);
    }, 1500);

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
      userCount: document.getElementById("user-count"),
      statusDot: document.getElementById("status-dot"),
      connectionTime: document.getElementById("connection-time"),
      messageCount: document.getElementById("message-count"),
      typingIndicator: document.getElementById("typing-indicator"),
      mobileMenuToggle: document.getElementById("mobile-menu-toggle"),
      sidebar: document.getElementById("sidebar"),
      sidebarClose: document.getElementById("sidebar-close"),
      notificationSound: document.getElementById("notification-sound"),
    };

    // Set default IP
    this.elements.serverIp.value = "10.232.89.10";

    // Set up event listeners
    this.setupEvents();

    // Start connection timer
    this.startConnectionTimer();

    // Add focus effects to inputs
    this.setupInputAnimations();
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

    // Typing indicator
    this.elements.messageInput.addEventListener("input", function () {
      if (self.connected) {
        self.sendTypingStatus();
        self.clearTypingTimeout();
        self.typingTimeout = setTimeout(() => {
          self.stopTypingStatus();
        }, 2000);
      }
    });

    // Mobile menu toggle
    this.elements.mobileMenuToggle.addEventListener("click", function () {
      self.toggleSidebar();
    });

    // Sidebar close
    this.elements.sidebarClose.addEventListener("click", function () {
      self.toggleSidebar(false);
    });

    // Close sidebar when clicking outside on mobile
    document.addEventListener("click", function (event) {
      if (window.innerWidth <= 1024) {
        const sidebar = self.elements.sidebar;
        const menuToggle = self.elements.mobileMenuToggle;
        const sidebarClose = self.elements.sidebarClose;

        if (
          sidebar.classList.contains("active") &&
          !sidebar.contains(event.target) &&
          !menuToggle.contains(event.target) &&
          !sidebarClose.contains(event.target)
        ) {
          self.toggleSidebar(false);
        }
      }
    });

    // Input animations
    this.elements.messageInput.addEventListener("focus", function () {
      this.parentElement.classList.add("focused");
    });

    this.elements.messageInput.addEventListener("blur", function () {
      this.parentElement.classList.remove("focused");
    });

    // Prevent form submission
    document.addEventListener("submit", function (e) {
      e.preventDefault();
    });

    // Window resize handler
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1024) {
        self.toggleSidebar(true);
      }
    });
  }

  setupInputAnimations() {
    const inputs = [
      this.elements.serverIp,
      this.elements.username,
      this.elements.messageInput,
    ];

    inputs.forEach((input) => {
      input.addEventListener("focus", function () {
        this.parentElement.classList.add("focused");
      });

      input.addEventListener("blur", function () {
        this.parentElement.classList.remove("focused");
      });
    });
  }

  toggleSidebar(force) {
    const sidebar = this.elements.sidebar;
    if (force !== undefined) {
      sidebar.classList.toggle("active", force);
    } else {
      sidebar.classList.toggle("active");
    }

    // Update menu icon
    const menuIcon = this.elements.mobileMenuToggle.querySelector("i");
    if (sidebar.classList.contains("active")) {
      menuIcon.className = "fas fa-times";
    } else {
      menuIcon.className = "fas fa-bars";
    }
  }

  connect() {
    const ip = this.elements.serverIp.value.trim();
    this.username = this.elements.username.value.trim();

    if (!ip) {
      this.showMessage("⚠️ Please enter server IP", "system");
      this.shakeElement(this.elements.serverIp.parentElement);
      return;
    }

    if (!this.username) {
      this.showMessage("⚠️ Please enter your name", "system");
      this.shakeElement(this.elements.username.parentElement);
      return;
    }

    // Create WebSocket connection
    const wsUrl = `ws://${ip}:8765`;
    console.log(`🔗 Connecting to: ${wsUrl}`);

    this.updateStatus("Connecting to server...", "connecting");

    try {
      this.ws = new WebSocket(wsUrl);
      this.setupWebSocketHandlers();
    } catch (error) {
      console.error("❌ Connection error:", error);
      this.showMessage(`Connection error: ${error.message}`, "system");
      this.updateStatus("Failed to connect", "offline");
      this.shakeElement(this.elements.connectBtn);
    }
  }

  setupWebSocketHandlers() {
    const self = this;

    this.ws.onopen = function () {
      console.log("✅ WebSocket connected successfully!");
      self.connected = true;
      self.reconnectAttempts = 0;
      self.connectionStartTime = new Date();
      self.updateStatus("Connected to chat server", "online");

      // Add connected class to container
      document.querySelector(".container").classList.add("connected");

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

      self.showMessage(
        "✅ Connected to chat server! You can now start messaging.",
        "system",
      );
      self.elements.messageInput.focus();

      // Update UI
      self.elements.statusDot.className = "indicator-dot online";
      self.elements.status.classList.add("connected");

      // Start connection timer
      self.startConnectionTimer();

      // Add animation to connect button
      self.elements.connectBtn.classList.add("connected");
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
      self.updateStatus("Connection error", "offline");
      self.showMessage(
        "❌ Connection error. Please check the server IP and try again.",
        "system",
      );
      self.elements.statusDot.className = "indicator-dot";
      self.elements.status.classList.remove("connected");
    };
  }

  handleServerMessage(data) {
    switch (data.type) {
      case "message":
        // Only show if message is NOT from yourself
        if (data.username !== this.username) {
          this.showMessage(data.content, "chat", data.username);
          this.playNotificationSound();
        }
        break;

      case "system":
        this.showMessage(data.content, "system");
        if (data.users) {
          this.updateUsersList(data.users);
        }
        break;

      case "typing":
        if (data.username !== this.username) {
          this.showTypingIndicator(data.username);
        }
        break;

      case "user_joined":
        this.showMessage(`👋 ${data.username} joined the chat`, "system");
        this.playNotificationSound();
        break;

      case "user_left":
        this.showMessage(`🚪 ${data.username} left the chat`, "system");
        break;
    }
  }

  sendMessage() {
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.showMessage("⚠️ Not connected to server", "system");
      this.shakeElement(this.elements.sendBtn);
      return;
    }

    const message = this.elements.messageInput.value.trim();
    if (!message) {
      this.shakeElement(this.elements.messageInput);
      return;
    }

    try {
      // Show message locally immediately
      this.showMessage(message, "chat", "You");
      this.messageCount++;
      this.elements.messageCount.textContent = this.messageCount;

      // Send to server
      this.ws.send(
        JSON.stringify({
          type: "message",
          content: message,
        }),
      );

      // Clear input and stop typing indicator
      this.elements.messageInput.value = "";
      this.stopTypingStatus();
      this.elements.messageInput.focus();

      // Add sent animation
      const lastMessage = this.elements.messages.lastElementChild;
      if (lastMessage) {
        lastMessage.classList.add("sent");
      }
    } catch (error) {
      console.error("❌ Error sending message:", error);
      this.showMessage(
        "❌ Failed to send message. Please try again.",
        "system",
      );
      this.shakeElement(this.elements.sendBtn);
    }
  }

  sendTypingStatus() {
    if (this.connected && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: "typing",
          username: this.username,
        }),
      );
    }
  }

  stopTypingStatus() {
    // This would typically send a "stopped typing" status to server
    // For now, we just clear the local timeout
    if (this.typingTimeout) {
      clearTimeout(this.typingTimeout);
      this.typingTimeout = null;
    }
  }

  clearTypingTimeout() {
    if (this.typingTimeout) {
      clearTimeout(this.typingTimeout);
    }
  }

  showTypingIndicator(username) {
    const indicator = this.elements.typingIndicator;
    const typingText = indicator.querySelector(".typing-text");

    typingText.textContent = `${username} is typing...`;
    indicator.style.display = "flex";

    // Hide indicator after 3 seconds
    setTimeout(() => {
      indicator.style.display = "none";
    }, 3000);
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
    this.updateStatus("Disconnected from server", "offline");

    // Remove connected class
    document.querySelector(".container").classList.remove("connected");

    // Disable chat interface
    this.elements.messageInput.disabled = true;
    this.elements.sendBtn.disabled = true;
    this.elements.connectBtn.disabled = false;
    this.elements.disconnectBtn.disabled = true;

    this.showMessage("⚠️ Disconnected from server", "system");
    this.updateUsersList([]);

    // Update UI
    this.elements.statusDot.className = "indicator-dot";
    this.elements.status.classList.remove("connected");
    this.elements.connectBtn.classList.remove("connected");

    // Stop connection timer
    this.stopConnectionTimer();

    // Hide typing indicator
    this.elements.typingIndicator.style.display = "none";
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
      li.className = "user-item empty";
      li.innerHTML = `
                <div class="user-avatar">
                    <i class="fas fa-user-slash"></i>
                </div>
                <div class="user-info">
                    <div class="user-name">No users online</div>
                    <div class="user-status">Waiting for connections</div>
                </div>
            `;
      usersList.appendChild(li);
      this.elements.userCount.textContent = "0";
    } else {
      users.forEach((user) => {
        const li = document.createElement("li");
        li.className = "user-item";

        // Add joined animation for new users
        if (
          !Array.from(usersList.children).some(
            (child) => child.querySelector(".user-name")?.textContent === user,
          )
        ) {
          li.classList.add("joined");
        }

        li.innerHTML = `
                    <div class="user-avatar">
                        <i class="fas fa-user"></i>
                    </div>
                    <div class="user-info">
                        <div class="user-name">${this.escapeHtml(user)}</div>
                        <div class="user-status">Online</div>
                    </div>
                `;
        usersList.appendChild(li);
      });
      this.elements.userCount.textContent = users.length.toString();
    }
  }

  updateStatus(text, status) {
    const statusEl = this.elements.status;
    statusEl.querySelector(".status-text").textContent = text;

    // Update status card class
    statusEl.className = "status-card";
    if (status === "online") {
      statusEl.classList.add("connected");
    } else if (status === "connecting") {
      statusEl.classList.add("connecting");
    }
  }

  startConnectionTimer() {
    this.stopConnectionTimer();

    this.connectionTimer = setInterval(() => {
      if (this.connectionStartTime) {
        const now = new Date();
        const diff = Math.floor((now - this.connectionStartTime) / 1000);
        const minutes = Math.floor(diff / 60);
        const seconds = diff % 60;
        this.elements.connectionTime.textContent = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
      }
    }, 1000);
  }

  stopConnectionTimer() {
    if (this.connectionTimer) {
      clearInterval(this.connectionTimer);
      this.connectionTimer = null;
    }
    this.elements.connectionTime.textContent = "00:00";
  }

  scrollToBottom() {
    this.elements.messages.scrollTop = this.elements.messages.scrollHeight;
  }

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  playNotificationSound() {
    if (this.elements.notificationSound) {
      this.elements.notificationSound.currentTime = 0;
      this.elements.notificationSound.play().catch((e) => {
        console.log("Audio play failed:", e);
      });
    }
  }

  shakeElement(element) {
    element.classList.add("shake");
    setTimeout(() => {
      element.classList.remove("shake");
    }, 500);
  }
}

// Add CSS for shake animation
const style = document.createElement("style");
style.textContent = `
  .shake {
    animation: shake 0.5s ease-in-out;
  }
  
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-5px); }
    75% { transform: translateX(5px); }
  }
`;
document.head.appendChild(style);

// Start the chat when page loads
window.addEventListener("DOMContentLoaded", function () {
  window.chatApp = new WiFiChat();
  console.log("🚀 WiFi Chat Enhanced ready!");
});

// Add beforeunload handler to disconnect properly
window.addEventListener("beforeunload", function () {
  if (window.chatApp && window.chatApp.ws) {
    window.chatApp.ws.close();
  }
});
