/* ============================================================
   Specter Legal Assistant — Plain Vanilla JavaScript
   - API unchanged: POST /ask { question } -> { answer, sources }
   - Strictly uses textContent / createElement (never innerHTML)
   ============================================================ */

(function () {
  "use strict";

  const STORAGE_KEY_CHATS = "specter_chats_v1";
  const STORAGE_KEY_THEME = "specter_theme_v1";
  const SVG_NS = "http://www.w3.org/2000/svg";
  const MOBILE_BREAKPOINT = 768;

  const QUICK_PROMPTS = [
    {
      tag: "Theft & FIR",
      text: "Someone stole my phone"
    },
    {
      tag: "Right to Information",
      text: "How do I file an RTI?"
    },
    {
      tag: "Consumer Rights",
      text: "A shop sold me a defective item"
    },
    {
      tag: "Cyber Safety",
      text: "What should I do after online financial fraud?"
    },
    {
      tag: "Tenancy",
      text: "Can a landlord keep my security deposit without reason?"
    },
    {
      tag: "Workplace",
      text: "What protections exist against workplace harassment?"
    }
  ];

  // DOM References
  const htmlEl = document.documentElement;
  const themeColorMeta = document.getElementById("theme-color-meta");
  const sidebar = document.getElementById("sidebar");
  const sidebarBackdrop = document.getElementById("sidebar-backdrop");
  const sidebarToggleBtn = document.getElementById("sidebar-toggle-btn");
  const closeMobileSidebarBtn = document.getElementById("close-mobile-sidebar");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");

  const newChatBtn = document.getElementById("new-chat-btn");
  const searchNavBtn = document.getElementById("search-nav-btn");
  const pinnedNavBtn = document.getElementById("pinned-nav-btn");
  const historyNavBtn = document.getElementById("history-nav-btn");
  const libraryNavBtn = document.getElementById("library-nav-btn");

  const historySearchInput = document.getElementById("history-search-input");
  const historyFilterLabel = document.getElementById("history-filter-label");
  const clearFilterBtn = document.getElementById("clear-filter-btn");
  const historyListEl = document.getElementById("history-list");

  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  const themeLabel = document.getElementById("theme-label");
  const profileBtn = document.getElementById("profile-btn");
  const profilePopover = document.getElementById("profile-popover");
  const clearHistoryBtn = document.getElementById("clear-history-btn");

  const stage = document.getElementById("stage");
  const chatScroll = document.getElementById("chat-scroll");
  const chatThread = document.getElementById("chat-thread");

  const chatForm = document.getElementById("chat-form");
  const composerPill = chatForm;
  const questionInput = document.getElementById("question-input");
  const sendBtn = document.getElementById("send-btn");
  const plusBtn = document.getElementById("plus-btn");
  const quickMenu = document.getElementById("quick-menu");
  const quickMenuList = document.getElementById("quick-menu-list");
  const expandSourcesToggle = document.getElementById("expand-sources-toggle");
  const micBtn = document.getElementById("mic-btn");
  const voiceStatus = document.getElementById("voice-status");
  const starterChipsEl = document.getElementById("starter-chips");

  const libraryModal = document.getElementById("library-modal");
  const closeLibraryModalBtn = document.getElementById("close-library-modal");
  const libraryGrid = document.getElementById("library-grid");

  const TOPIC_RULES = [
    {
      label: "Crime & Police",
      keywords: ["Nyaya Sanhita", "Suraksha Sanhita", "Sakshya"]
    },
    {
      label: "Cyber",
      keywords: ["Information Technology"]
    },
    {
      label: "Women & Children",
      keywords: ["Domestic Violence", "Sexual Harassment", "Sexual Offences"]
    },
    {
      label: "Consumer",
      keywords: ["Consumer Protection"]
    },
    {
      label: "Traffic",
      keywords: ["Motor Vehicles"]
    },
    {
      label: "Rights & Government",
      keywords: ["Constitution", "Right to Information", "Scheduled Castes"]
    }
  ];

  // Application State
  let chats = loadChats();
  let activeChatId = null;
  let historyFilter = "all"; // "all" | "pinned" | "topic"
  let activeTopicFilter = "";
  let searchQuery = "";
  let autoExpandSources = false;
  let isRequestInFlight = false;
  let activeTyping = null; // { cancel: Function, finishNow: Function }
  let recognition = null;
  let isListening = false;

  // ============================================================
  // Safe Storage Helpers
  // ============================================================

  function loadChats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CHATS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function saveChats() {
    try {
      localStorage.setItem(STORAGE_KEY_CHATS, JSON.stringify(chats.slice(0, 40)));
    } catch (_err) {
      // Ignore storage quota or privacy-mode errors gracefully
    }
  }

  function loadTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      return saved === "dark" ? "dark" : "light";
    } catch (_err) {
      return "light";
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch (_err) {
      // Ignore storage errors
    }
  }

  // ============================================================
  // SVG Icon Helper (DOM-only, zero innerHTML)
  // ============================================================

  function createIcon(paths, size) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.85");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    if (size) {
      svg.setAttribute("width", String(size));
      svg.setAttribute("height", String(size));
    }
    paths.forEach(function (spec) {
      const el = document.createElementNS(SVG_NS, spec.tag);
      Object.keys(spec.attrs).forEach(function (key) {
        el.setAttribute(key, spec.attrs[key]);
      });
      svg.appendChild(el);
    });
    return svg;
  }

  function iconScales() {
    return createIcon([
      { tag: "path", attrs: { d: "M12 3v18" } },
      { tag: "path", attrs: { d: "M5 7h14" } },
      { tag: "path", attrs: { d: "M5 7l-2.2 5.4a2.4 2.4 0 0 0 4.4 0L5 7z" } },
      { tag: "path", attrs: { d: "M19 7l-2.2 5.4a2.4 2.4 0 0 0 4.4 0L19 7z" } },
      { tag: "path", attrs: { d: "M8.5 21h7" } }
    ]);
  }

  function iconChevronDown() {
    const svg = createIcon([{ tag: "path", attrs: { d: "m6 9 6 6 6-6" } }]);
    svg.classList.add("source-chevron");
    return svg;
  }

  function iconCopy() {
    return createIcon([
      { tag: "rect", attrs: { width: "14", height: "14", x: "8", y: "8", rx: "2.5" } },
      { tag: "path", attrs: { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" } }
    ]);
  }

  function iconCheck() {
    return createIcon([{ tag: "path", attrs: { d: "m20 6-11 11-5-5" } }]);
  }

  function iconAlert() {
    return createIcon([
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "10" } },
      { tag: "line", attrs: { x1: "12", y1: "8", x2: "12", y2: "12" } },
      { tag: "line", attrs: { x1: "12", y1: "16", x2: "12.01", y2: "16" } }
    ]);
  }

  function iconPin() {
    return createIcon([
      { tag: "path", attrs: { d: "M12 17v5" } },
      {
        tag: "path",
        attrs: {
          d: "M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"
        }
      }
    ]);
  }

  function iconTrash() {
    return createIcon([
      { tag: "path", attrs: { d: "M3 6h18" } },
      { tag: "path", attrs: { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" } },
      { tag: "path", attrs: { d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" } }
    ]);
  }

  // ============================================================
  // Theme Handling
  // ============================================================

  function applyTheme(theme) {
    htmlEl.setAttribute("data-theme", theme);
    themeLabel.textContent = theme === "dark" ? "Light glass" : "Dark glass";
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", theme === "dark" ? "#0b0e14" : "#f5f8fc");
    }
  }

  applyTheme(loadTheme());

  themeToggleBtn.addEventListener("click", function () {
    const next = htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    saveTheme(next);
  });

  // ============================================================
  // Sidebar & Mobile Drawer
  // ============================================================

  function isMobileViewport() {
    return window.innerWidth <= MOBILE_BREAKPOINT;
  }

  function setActiveNavButton(targetBtn) {
    [newChatBtn, searchNavBtn, pinnedNavBtn, historyNavBtn, libraryNavBtn].forEach(
      function (btn) {
        btn.classList.toggle("active", btn === targetBtn);
      }
    );
  }

  function expandSidebar(expand) {
    if (isMobileViewport()) {
      sidebar.classList.toggle("mobile-open", expand);
      sidebarBackdrop.hidden = !expand;
      if (mobileMenuBtn) mobileMenuBtn.setAttribute("aria-expanded", String(expand));
    } else {
      sidebar.classList.toggle("expanded", expand);
      sidebarToggleBtn.setAttribute("aria-expanded", String(expand));
    }
  }

  function closeMobileSidebar() {
    sidebar.classList.remove("mobile-open");
    sidebarBackdrop.hidden = true;
    if (mobileMenuBtn) mobileMenuBtn.setAttribute("aria-expanded", "false");
  }

  sidebarToggleBtn.addEventListener("click", function () {
    if (isMobileViewport()) {
      closeMobileSidebar();
    } else {
      expandSidebar(!sidebar.classList.contains("expanded"));
    }
  });

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener("click", function () {
      expandSidebar(true);
    });
  }

  closeMobileSidebarBtn.addEventListener("click", closeMobileSidebar);
  sidebarBackdrop.addEventListener("click", closeMobileSidebar);

  window.addEventListener("resize", function () {
    if (!isMobileViewport()) {
      sidebarBackdrop.hidden = true;
      sidebar.classList.remove("mobile-open");
      if (mobileMenuBtn) mobileMenuBtn.setAttribute("aria-expanded", "false");
    }
  });

  // Nav actions
  newChatBtn.addEventListener("click", function () {
    startNewChat();
    setActiveNavButton(newChatBtn);
    if (isMobileViewport()) closeMobileSidebar();
  });

  searchNavBtn.addEventListener("click", function () {
    historyFilter = "all";
    activeTopicFilter = "";
    updateFilterUI();
    renderHistoryList();
    expandSidebar(true);
    setActiveNavButton(searchNavBtn);
    window.setTimeout(function () {
      historySearchInput.focus();
    }, 180);
  });

  pinnedNavBtn.addEventListener("click", function () {
    historyFilter = "pinned";
    activeTopicFilter = "";
    updateFilterUI();
    renderHistoryList();
    expandSidebar(true);
    setActiveNavButton(pinnedNavBtn);
  });

  historyNavBtn.addEventListener("click", function () {
    historyFilter = "all";
    activeTopicFilter = "";
    updateFilterUI();
    renderHistoryList();
    expandSidebar(true);
    setActiveNavButton(historyNavBtn);
  });

  libraryNavBtn.addEventListener("click", function () {
    renderTopicsModal();
    openLibraryModal();
    if (isMobileViewport()) closeMobileSidebar();
  });

  historySearchInput.addEventListener("input", function () {
    searchQuery = historySearchInput.value.trim().toLowerCase();
    renderHistoryList();
  });

  clearFilterBtn.addEventListener("click", function () {
    historyFilter = "all";
    activeTopicFilter = "";
    searchQuery = "";
    historySearchInput.value = "";
    updateFilterUI();
    renderHistoryList();
    setActiveNavButton(historyNavBtn);
  });

  function updateFilterUI() {
    if (historyFilter === "pinned") {
      historyFilterLabel.textContent = "Pinned";
      clearFilterBtn.hidden = false;
    } else if (historyFilter === "topic" && activeTopicFilter) {
      historyFilterLabel.textContent = activeTopicFilter;
      clearFilterBtn.hidden = false;
    } else {
      historyFilterLabel.textContent = "Recent";
      clearFilterBtn.hidden = true;
    }
  }

  // ============================================================
  // Popovers & Topic Library Modal
  // ============================================================

  function closeAllPopovers() {
    quickMenu.hidden = true;
    plusBtn.setAttribute("aria-expanded", "false");
    profilePopover.hidden = true;
    profileBtn.setAttribute("aria-expanded", "false");
  }

  plusBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    const willOpen = quickMenu.hidden;
    closeAllPopovers();
    quickMenu.hidden = !willOpen;
    plusBtn.setAttribute("aria-expanded", String(willOpen));
  });

  profileBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    const willOpen = profilePopover.hidden;
    closeAllPopovers();
    profilePopover.hidden = !willOpen;
    profileBtn.setAttribute("aria-expanded", String(willOpen));
  });

  clearHistoryBtn.addEventListener("click", function () {
    chats = [];
    saveChats();
    startNewChat();
    renderHistoryList();
    closeAllPopovers();
  });

  document.addEventListener("click", function (event) {
    if (!quickMenu.contains(event.target) && event.target !== plusBtn) {
      quickMenu.hidden = true;
      plusBtn.setAttribute("aria-expanded", "false");
    }
    if (!profilePopover.contains(event.target) && !profileBtn.contains(event.target)) {
      profilePopover.hidden = true;
      profileBtn.setAttribute("aria-expanded", "false");
    }
  });

  function openLibraryModal() {
    closeAllPopovers();
    libraryModal.hidden = false;
    closeLibraryModalBtn.focus();
  }

  function closeLibraryModal() {
    libraryModal.hidden = true;
  }

  closeLibraryModalBtn.addEventListener("click", closeLibraryModal);
  libraryModal.addEventListener("click", function (event) {
    if (event.target === libraryModal) closeLibraryModal();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeAllPopovers();
      if (!libraryModal.hidden) closeLibraryModal();
      if (isMobileViewport() && sidebar.classList.contains("mobile-open")) {
        closeMobileSidebar();
      }
    }
  });

  function isBnssSection173Only(act, section) {
    if (!act.toLowerCase().includes("bharatiya nagarik suraksha sanhita")) {
      return false;
    }
    const normalized = String(section || "")
      .trim()
      .toLowerCase()
      .replace(/^(sections?|sec\.?|s\.)\s*/i, "");
    if (!normalized) return false;
    if (/^173\s*[-–—]\s*\d/.test(normalized)) return false;
    return /^173(\s*\([a-z0-9]+\))*(\s*[:\-–—].*)?$/i.test(normalized);
  }

  function getTopicLabels(sources) {
    if (!Array.isArray(sources) || sources.length === 0) return [];
    const matched = new Set();

    sources.forEach(function (src) {
      if (!src || !src.act) return;
      const act = String(src.act);
      const section = src.section ? String(src.section) : "";
      if (isBnssSection173Only(act, section)) return;

      const actLower = act.toLowerCase();
      TOPIC_RULES.forEach(function (rule) {
        if (matched.has(rule.label)) return;
        const hits = rule.keywords.some(function (kw) {
          return actLower.includes(kw.toLowerCase());
        });
        if (hits) matched.add(rule.label);
      });
    });

    return TOPIC_RULES.map(function (r) {
      return r.label;
    }).filter(function (label) {
      return matched.has(label);
    });
  }

  function getChatTopics(chat) {
    const labels = new Set();
    (chat.messages || []).forEach(function (msg) {
      if (msg.role === "assistant" && Array.isArray(msg.sources)) {
        getTopicLabels(msg.sources).forEach(function (label) {
          labels.add(label);
        });
      }
    });
    return labels;
  }

  function filterByTopic(label) {
    historyFilter = "topic";
    activeTopicFilter = label;
    updateFilterUI();
    renderHistoryList();
    expandSidebar(true);
    setActiveNavButton(libraryNavBtn);
  }

  function renderTopicsModal() {
    while (libraryGrid.firstChild) {
      libraryGrid.removeChild(libraryGrid.firstChild);
    }

    TOPIC_RULES.forEach(function (rule) {
      const count = chats.filter(function (chat) {
        return getChatTopics(chat).has(rule.label);
      }).length;

      const card = document.createElement("button");
      card.type = "button";
      card.className = "library-card";
      if (historyFilter === "topic" && activeTopicFilter === rule.label) {
        card.classList.add("active");
      }

      const row = document.createElement("div");
      row.className = "library-card-row";

      const title = document.createElement("span");
      title.className = "library-card-title";
      title.textContent = rule.label;

      const badge = document.createElement("span");
      badge.className = "library-card-count";
      badge.textContent = String(count);

      row.appendChild(title);
      row.appendChild(badge);
      card.appendChild(row);

      card.addEventListener("click", function () {
        closeLibraryModal();
        filterByTopic(rule.label);
      });
      libraryGrid.appendChild(card);
    });
  }

  function populateQuickPrompts() {
    // 1. Empty-state starter chips (Specter's core prompts)
    QUICK_PROMPTS.slice(0, 3).forEach(function (item) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "starter-chip";
      chip.textContent = item.text;
      chip.addEventListener("click", function () {
        submitQuestion(item.text);
      });
      starterChipsEl.appendChild(chip);
    });

    // 2. "+" composer quick menu
    QUICK_PROMPTS.slice(0, 4).forEach(function (item) {
      const menuBtn = document.createElement("button");
      menuBtn.type = "button";
      menuBtn.className = "quick-menu-item";
      menuBtn.setAttribute("role", "menuitem");
      menuBtn.textContent = item.text;
      menuBtn.addEventListener("click", function () {
        closeAllPopovers();
        submitQuestion(item.text);
      });
      quickMenuList.appendChild(menuBtn);
    });

    // 3. Initial topics modal chips
    renderTopicsModal();
  }

  // Auto-expand sources toggle chip
  expandSourcesToggle.addEventListener("click", function () {
    autoExpandSources = !autoExpandSources;
    expandSourcesToggle.setAttribute("aria-pressed", String(autoExpandSources));
  });

  // ============================================================
  // Chat History Management (Client-side Only)
  // ============================================================

  function getActiveChat() {
    if (!activeChatId) return null;
    return chats.find(function (c) {
      return c.id === activeChatId;
    }) || null;
  }

  function createChatRecord(firstQuestion) {
    const cleanTitle = firstQuestion.trim().replace(/\s+/g, " ");
    const chat = {
      id: "chat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
      title: cleanTitle.length > 48 ? cleanTitle.slice(0, 48) + "…" : cleanTitle,
      pinned: false,
      updatedAt: Date.now(),
      messages: []
    };
    chats.unshift(chat);
    activeChatId = chat.id;
    saveChats();
    renderHistoryList();
    return chat;
  }

  function renderHistoryList() {
    while (historyListEl.firstChild) {
      historyListEl.removeChild(historyListEl.firstChild);
    }

    const filtered = chats.filter(function (chat) {
      if (historyFilter === "pinned" && !chat.pinned) return false;
      if (historyFilter === "topic" && activeTopicFilter && !getChatTopics(chat).has(activeTopicFilter)) {
        return false;
      }
      if (searchQuery) {
        const titleMatch = (chat.title || "").toLowerCase().includes(searchQuery);
        const bodyMatch = (chat.messages || []).some(function (m) {
          return (m.text || "").toLowerCase().includes(searchQuery);
        });
        return titleMatch || bodyMatch;
      }
      return true;
    });

    // Sort pinned first, then newest
    filtered.sort(function (a, b) {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "history-empty";
      empty.textContent =
        historyFilter === "pinned"
          ? "No pinned conversations yet."
          : historyFilter === "topic" && activeTopicFilter
            ? "No saved chats for " + activeTopicFilter + " yet."
            : searchQuery
              ? "No matching conversations."
              : "Your recent chats will appear here.";
      historyListEl.appendChild(empty);
      return;
    }

    filtered.forEach(function (chat) {
      const row = document.createElement("div");
      row.className = "history-item";
      row.setAttribute("role", "listitem");
      if (chat.id === activeChatId) row.classList.add("active");
      if (chat.pinned) row.classList.add("is-pinned");

      const selectBtn = document.createElement("button");
      selectBtn.type = "button";
      selectBtn.className = "history-item-select";
      selectBtn.textContent = chat.title || "Conversation";
      selectBtn.title = chat.title || "Conversation";
      selectBtn.addEventListener("click", function () {
        openChat(chat.id);
        if (isMobileViewport()) closeMobileSidebar();
      });

      const actions = document.createElement("div");
      actions.className = "history-item-actions";

      const pinBtn = document.createElement("button");
      pinBtn.type = "button";
      pinBtn.className = "history-action-btn" + (chat.pinned ? " pinned" : "");
      pinBtn.setAttribute("aria-label", chat.pinned ? "Unpin chat" : "Pin chat");
      pinBtn.title = chat.pinned ? "Unpin" : "Pin";
      pinBtn.appendChild(iconPin());
      pinBtn.addEventListener("click", function (event) {
        event.stopPropagation();
        chat.pinned = !chat.pinned;
        saveChats();
        renderHistoryList();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "history-action-btn delete";
      delBtn.setAttribute("aria-label", "Delete chat");
      delBtn.title = "Delete";
      delBtn.appendChild(iconTrash());
      delBtn.addEventListener("click", function (event) {
        event.stopPropagation();
        chats = chats.filter(function (c) {
          return c.id !== chat.id;
        });
        saveChats();
        if (activeChatId === chat.id) {
          startNewChat();
        } else {
          renderHistoryList();
        }
      });

      actions.appendChild(pinBtn);
      actions.appendChild(delBtn);

      row.appendChild(selectBtn);
      row.appendChild(actions);
      historyListEl.appendChild(row);
    });
  }

  function startNewChat() {
    if (activeTyping) {
      activeTyping.cancel();
      activeTyping = null;
    }
    setSendButtonTyping(false);
    activeChatId = null;
    clearThread();
    stage.classList.add("is-empty");
    questionInput.value = "";
    autoResizeTextarea();
    updateSendButtonState();
    renderHistoryList();
    questionInput.focus();
  }

  function openChat(chatId) {
    const target = chats.find(function (c) {
      return c.id === chatId;
    });
    if (!target) return;

    if (activeTyping) {
      activeTyping.cancel();
      activeTyping = null;
    }
    setSendButtonTyping(false);

    activeChatId = target.id;
    clearThread();
    stage.classList.remove("is-empty");

    (target.messages || []).forEach(function (msg) {
      if (msg.role === "user") {
        appendUserMessage(msg.text);
      } else if (msg.role === "assistant") {
        const ui = appendAssistantShell();
        ui.textEl.textContent = msg.text || "";
        appendAssistantPostContent(ui.contentEl, ui.actionsEl, msg.text || "", msg.sources || []);
      } else if (msg.role === "error") {
        appendErrorMessage(msg.text, msg.question || "");
      }
    });

    scrollToBottom(true);
    renderHistoryList();
    setActiveNavButton(newChatBtn);
  }

  function clearThread() {
    while (chatThread.firstChild) {
      chatThread.removeChild(chatThread.firstChild);
    }
  }

  // ============================================================
  // Textarea Auto-Resize & Keyboard Handling
  // ============================================================

  function autoResizeTextarea() {
    questionInput.style.height = "auto";
    const nextHeight = Math.min(questionInput.scrollHeight, 168);
    questionInput.style.height = nextHeight + "px";
    composerPill.classList.toggle("is-multiline", nextHeight > 54);
  }

  function updateSendButtonState() {
    if (activeTyping) {
      sendBtn.disabled = false;
      return;
    }
    const hasText = questionInput.value.trim().length > 0;
    sendBtn.disabled = isRequestInFlight || !hasText;
  }

  function setSendButtonTyping(typing) {
    sendBtn.classList.toggle("is-typing", typing);
    sendBtn.setAttribute("aria-label", typing ? "Show full answer" : "Send question");
    sendBtn.title = typing ? "Finish typing" : "Send";
    updateSendButtonState();
  }

  questionInput.addEventListener("input", function () {
    autoResizeTextarea();
    updateSendButtonState();
  });

  questionInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!isRequestInFlight && !activeTyping && questionInput.value.trim()) {
        submitQuestion(questionInput.value.trim());
      }
    }
  });

  chatForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (activeTyping) {
      activeTyping.finishNow();
      return;
    }
    const question = questionInput.value.trim();
    if (!question || isRequestInFlight) return;
    submitQuestion(question);
  });

  // ============================================================
  // Voice Dictation (Graceful Web Speech API Support)
  // ============================================================

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  function showVoiceStatus(text, autoClearMs) {
    if (!text) {
      voiceStatus.hidden = true;
      voiceStatus.textContent = "";
      return;
    }
    voiceStatus.textContent = text;
    voiceStatus.hidden = false;
    if (autoClearMs) {
      window.setTimeout(function () {
        if (!isListening) showVoiceStatus("");
      }, autoClearMs);
    }
  }

  micBtn.addEventListener("click", function () {
    if (!SpeechRecognition) {
      showVoiceStatus("Voice input is not supported in this browser.", 3200);
      return;
    }

    if (isListening && recognition) {
      recognition.stop();
      return;
    }

    try {
      recognition = new SpeechRecognition();
      recognition.lang = "en-IN";
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      const baseText = questionInput.value.trim();
      let finalTranscript = "";

      recognition.onstart = function () {
        isListening = true;
        micBtn.classList.add("is-listening");
        showVoiceStatus("Listening… tap the mic again to stop.");
      };

      recognition.onresult = function (event) {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const chunk = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += chunk;
          } else {
            interim += chunk;
          }
        }
        const combined = (baseText ? baseText + " " : "") + (finalTranscript + interim).trim();
        questionInput.value = combined;
        autoResizeTextarea();
        updateSendButtonState();
      };

      recognition.onerror = function () {
        showVoiceStatus("Could not capture audio. Please type your question.", 3200);
      };

      recognition.onend = function () {
        isListening = false;
        micBtn.classList.remove("is-listening");
        showVoiceStatus("");
        questionInput.focus();
      };

      recognition.start();
    } catch (_err) {
      isListening = false;
      micBtn.classList.remove("is-listening");
      showVoiceStatus("Voice input could not start.", 3200);
    }
  });

  // ============================================================
  // Message Rendering (100% textContent, zero innerHTML)
  // ============================================================

  function scrollToBottom(instant) {
    if (!chatScroll) return;
    chatScroll.scrollTo({
      top: chatScroll.scrollHeight,
      behavior: instant ? "auto" : "smooth"
    });
  }

  function isNearBottom() {
    return chatScroll.scrollHeight - chatScroll.scrollTop - chatScroll.clientHeight < 140;
  }

  function appendUserMessage(text) {
    const row = document.createElement("div");
    row.className = "message-row user";

    const bubble = document.createElement("div");
    bubble.className = "user-bubble";
    bubble.textContent = text;

    row.appendChild(bubble);
    chatThread.appendChild(row);
    return row;
  }

  function appendAssistantShell() {
    const row = document.createElement("div");
    row.className = "message-row assistant";

    const avatar = document.createElement("div");
    avatar.className = "assistant-avatar";
    avatar.appendChild(iconScales());

    const contentEl = document.createElement("div");
    contentEl.className = "assistant-content";

    const textEl = document.createElement("div");
    textEl.className = "assistant-text";

    const actionsEl = document.createElement("div");
    actionsEl.className = "message-actions";

    contentEl.appendChild(textEl);
    contentEl.appendChild(actionsEl);
    row.appendChild(avatar);
    row.appendChild(contentEl);
    chatThread.appendChild(row);

    return { row: row, contentEl: contentEl, textEl: textEl, actionsEl: actionsEl };
  }

  function createLoadingIndicator() {
    const wrap = document.createElement("div");
    wrap.className = "loading-indicator";

    const dots = document.createElement("span");
    dots.className = "typing-dots";
    dots.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 3; i += 1) {
      dots.appendChild(document.createElement("span"));
    }

    const label = document.createElement("span");
    label.textContent = "Searching legal provisions…";

    wrap.appendChild(dots);
    wrap.appendChild(label);
    return wrap;
  }

  function createCopyButton(fullText) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "msg-action-btn";
    btn.setAttribute("aria-label", "Copy answer");

    const iconWrap = document.createElement("span");
    iconWrap.style.display = "inline-flex";
    iconWrap.appendChild(iconCopy());

    const label = document.createElement("span");
    label.textContent = "Copy";

    btn.appendChild(iconWrap);
    btn.appendChild(label);

    btn.addEventListener("click", function () {
      const done = function () {
        btn.classList.add("copied");
        while (iconWrap.firstChild) iconWrap.removeChild(iconWrap.firstChild);
        iconWrap.appendChild(iconCheck());
        label.textContent = "Copied";
        window.setTimeout(function () {
          btn.classList.remove("copied");
          while (iconWrap.firstChild) iconWrap.removeChild(iconWrap.firstChild);
          iconWrap.appendChild(iconCopy());
          label.textContent = "Copy";
        }, 1800);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(fullText).then(done).catch(function () { });
      }
    });

    return btn;
  }

  function buildTopicChips(sources) {
    const labels = getTopicLabels(sources);
    if (labels.length === 0) return null;

    const wrap = document.createElement("div");
    wrap.className = "topic-chips";
    wrap.setAttribute("aria-label", "Topic labels");

    labels.forEach(function (label) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "topic-chip";
      chip.textContent = label;
      chip.title = "Filter chats by " + label;
      chip.addEventListener("click", function () {
        filterByTopic(label);
      });
      wrap.appendChild(chip);
    });

    return wrap;
  }

  function appendAssistantPostContent(contentEl, actionsEl, answer, sources) {
    const topicChipsEl = buildTopicChips(sources);
    if (topicChipsEl) {
      contentEl.insertBefore(topicChipsEl, actionsEl);
    }
    actionsEl.appendChild(createCopyButton(answer));
    if (Array.isArray(sources) && sources.length > 0) {
      contentEl.appendChild(buildSourcesSection(sources, autoExpandSources));
    }
  }

  function buildSourcesSection(sources, startExpanded) {
    const section = document.createElement("section");
    section.className = "sources-section";
    section.setAttribute("aria-label", "Legal sources");

    const header = document.createElement("div");
    header.className = "sources-header";

    const headerText = document.createElement("span");
    headerText.textContent = "Legal Sources";

    const countBadge = document.createElement("span");
    countBadge.className = "sources-count";
    countBadge.textContent = String(sources.length);

    header.appendChild(headerText);
    header.appendChild(countBadge);
    section.appendChild(header);

    const list = document.createElement("div");
    list.className = "sources-list";

    sources.forEach(function (src, index) {
      const actText = src && src.act ? String(src.act) : "Legal Source " + (index + 1);
      const sectionText = src && src.section ? String(src.section) : "";
      const bodyText = src && src.text ? String(src.text) : "No provision excerpt provided.";

      const card = document.createElement("div");
      card.className = "source-card";
      if (startExpanded) card.classList.add("open");

      const panelId =
        "source-panel-" + Date.now() + "-" + index + "-" + Math.random().toString(36).slice(2, 6);

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "source-trigger";
      trigger.setAttribute("aria-expanded", String(Boolean(startExpanded)));
      trigger.setAttribute("aria-controls", panelId);

      const meta = document.createElement("span");
      meta.className = "source-meta";

      const actEl = document.createElement("span");
      actEl.className = "source-act";
      actEl.textContent = actText;
      meta.appendChild(actEl);

      if (sectionText) {
        const secBadge = document.createElement("span");
        secBadge.className = "source-section-badge";
        secBadge.textContent = sectionText;
        meta.appendChild(secBadge);
      }

      trigger.appendChild(meta);
      trigger.appendChild(iconChevronDown());

      const bodyWrap = document.createElement("div");
      bodyWrap.className = "source-body-wrap";
      bodyWrap.id = panelId;

      const bodyInner = document.createElement("div");
      bodyInner.className = "source-body-inner";

      const bodyP = document.createElement("p");
      bodyP.className = "source-text";
      bodyP.textContent = bodyText;

      bodyInner.appendChild(bodyP);
      bodyWrap.appendChild(bodyInner);

      trigger.addEventListener("click", function () {
        const isOpen = card.classList.toggle("open");
        trigger.setAttribute("aria-expanded", String(isOpen));
      });

      card.appendChild(trigger);
      card.appendChild(bodyWrap);
      list.appendChild(card);
    });

    section.appendChild(list);
    return section;
  }

  function appendErrorMessage(errorText, retryQuestion) {
    const row = document.createElement("div");
    row.className = "message-row assistant";

    const avatar = document.createElement("div");
    avatar.className = "assistant-avatar";
    avatar.appendChild(iconScales());

    const contentEl = document.createElement("div");
    contentEl.className = "assistant-content";

    const card = document.createElement("div");
    card.className = "error-card";
    card.setAttribute("role", "alert");

    const cardContent = document.createElement("div");
    cardContent.className = "error-card-content";
    cardContent.appendChild(iconAlert());

    const msgSpan = document.createElement("span");
    msgSpan.textContent = errorText;
    cardContent.appendChild(msgSpan);

    card.appendChild(cardContent);

    if (retryQuestion) {
      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "retry-btn";
      retryBtn.textContent = "Retry";
      retryBtn.addEventListener("click", function () {
        const chat = getActiveChat();
        if (chat && Array.isArray(chat.messages)) {
          const idx = chat.messages.findIndex(function (m) {
            return m.role === "error" && m.question === retryQuestion;
          });
          if (idx !== -1) {
            chat.messages.splice(idx, 1);
            saveChats();
          }
        }
        row.remove();
        submitQuestion(retryQuestion, true);
      });
      card.appendChild(retryBtn);
    }

    contentEl.appendChild(card);
    row.appendChild(avatar);
    row.appendChild(contentEl);
    chatThread.appendChild(row);
    return row;
  }

  // ============================================================
  // Smooth Adaptive Typing Effect
  // ============================================================

  function typeText(textEl, fullText, onComplete) {
    const safeText = typeof fullText === "string" ? fullText : "";
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || safeText.length === 0) {
      textEl.textContent = safeText;
      onComplete();
      return {
        cancel: function () { },
        finishNow: function () { }
      };
    }

    let cursor = 0;
    let timerId = null;
    let stopped = false;

    // Keep total typing duration crisp even for long answers (~2.5-3.5s max)
    const stepSize = Math.max(1, Math.ceil(safeText.length / 190));
    const intervalMs = 16;

    const textNode = document.createTextNode("");
    const caret = document.createElement("span");
    caret.className = "typing-caret";
    caret.setAttribute("aria-hidden", "true");

    textEl.textContent = "";
    textEl.appendChild(textNode);
    textEl.appendChild(caret);

    function finalize(invokeCallback) {
      if (stopped) return;
      stopped = true;
      if (timerId !== null) window.clearTimeout(timerId);
      caret.remove();
      textNode.nodeValue = safeText;
      if (invokeCallback) onComplete();
    }

    function tick() {
      if (stopped) return;
      cursor = Math.min(safeText.length, cursor + stepSize);
      textNode.nodeValue = safeText.slice(0, cursor);
      if (isNearBottom()) scrollToBottom(true);

      if (cursor >= safeText.length) {
        finalize(true);
      } else {
        timerId = window.setTimeout(tick, intervalMs);
      }
    }

    timerId = window.setTimeout(tick, intervalMs);

    return {
      cancel: function () {
        finalize(false);
      },
      finishNow: function () {
        finalize(true);
      }
    };
  }

  // ============================================================
  // Submit Flow — POST /ask (Contract Unchanged)
  // ============================================================

  async function submitQuestion(rawQuestion, isRetry) {
    const question = (rawQuestion || "").trim();
    if (!question || isRequestInFlight) return;

    if (activeTyping) {
      activeTyping.finishNow();
    }

    closeAllPopovers();
    stage.classList.remove("is-empty");

    let chat = getActiveChat();
    if (!chat) {
      chat = createChatRecord(question);
    }

    // Reset input immediately for snappy UX
    questionInput.value = "";
    autoResizeTextarea();

    if (!isRetry) {
      appendUserMessage(question);
      chat.messages.push({ role: "user", text: question });
      chat.updatedAt = Date.now();
      saveChats();
      renderHistoryList();
    }

    const assistantUI = appendAssistantShell();
    const loader = createLoadingIndicator();
    assistantUI.contentEl.insertBefore(loader, assistantUI.textEl);
    scrollToBottom(false);

    isRequestInFlight = true;
    updateSendButtonState();

    try {
      const response = await fetch("/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ question: question })
      });

      if (!response.ok) {
        throw new Error("Server returned status " + response.status + ".");
      }

      const data = await response.json();
      const answer =
        data && typeof data.answer === "string"
          ? data.answer
          : "No answer was returned by the server.";
      const sources = data && Array.isArray(data.sources) ? data.sources : [];

      loader.remove();

      // Persist answer immediately so history stays consistent
      chat.messages.push({ role: "assistant", text: answer, sources: sources });
      chat.updatedAt = Date.now();
      saveChats();

      isRequestInFlight = false;
      setSendButtonTyping(true);

      const currentChatIdAtStart = chat.id;
      activeTyping = typeText(assistantUI.textEl, answer, function () {
        activeTyping = null;
        setSendButtonTyping(false);

        if (activeChatId !== currentChatIdAtStart) return;

        appendAssistantPostContent(assistantUI.contentEl, assistantUI.actionsEl, answer, sources);
        if (isNearBottom()) scrollToBottom(false);
      });
    } catch (_error) {
      loader.remove();
      assistantUI.row.remove();
      isRequestInFlight = false;
      setSendButtonTyping(false);

      const errorMessage =
        "Something went wrong while fetching your answer. Please check your connection and try again.";
      appendErrorMessage(errorMessage, question);
      chat.messages.push({ role: "error", text: errorMessage, question: question });
      chat.updatedAt = Date.now();
      saveChats();
      scrollToBottom(false);
    } finally {
      updateSendButtonState();
    }
  }

  // ============================================================
  // Initialize UI
  // ============================================================

  populateQuickPrompts();
  renderHistoryList();
  autoResizeTextarea();
  updateSendButtonState();
})();
