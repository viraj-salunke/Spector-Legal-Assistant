/* ============================================================
   Specter Legal Assistant — Plain Vanilla JavaScript
   - API unchanged: POST /ask { question } -> { answer, sources }
   - Strictly uses textContent / createElement (never innerHTML)
   ============================================================ */

(function () {
  "use strict";

  const STORAGE_KEY_CHATS = "specter_chats";
  const MAX_CHATS = 50;
  const MAX_CHAT_TITLE_LEN = 80;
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

  const profileBtn = document.getElementById("profile-btn");
  const profilePopover = document.getElementById("profile-popover");
  const clearHistoryBtn = document.getElementById("clear-history-btn");
  const deleteAllChatsBtn = document.getElementById("delete-all-chats-btn");

  const stage = document.getElementById("stage");
  const chatScroll = document.getElementById("chat-scroll");
  const chatThread = document.getElementById("chat-thread");

  const chatForm = document.getElementById("chat-form");
  const composerPill = chatForm;
  const questionInput = document.getElementById("question-input");
  const sendBtn = document.getElementById("send-btn");
  const plusBtn = document.getElementById("plus-btn");
  const webBtn = document.getElementById("webBtn");
  const webStatusPill = document.getElementById("web-status-pill");
  const webModeChip = document.getElementById("web-mode-chip");
  const webModeChipClose = document.getElementById("web-mode-chip-close");
  const quickMenu = document.getElementById("quick-menu");
  const quickMenuList = document.getElementById("quick-menu-list");
  const expandSourcesToggle = document.getElementById("expand-sources-toggle");
  const micBtn = document.getElementById("mic-btn");
  const voiceStatus = document.getElementById("voice-status");
  const starterChipsEl = document.getElementById("starter-chips");

  const libraryPage = document.getElementById("library-page");
  const libraryBreadcrumbs = document.getElementById("library-breadcrumbs");
  const libraryReturnChatBtn = document.getElementById("library-return-chat-btn");
  const libraryPageContent = document.getElementById("library-page-content");
  const mobileTabChat = document.getElementById("mobile-tab-chat");
  const mobileTabLibrary = document.getElementById("mobile-tab-library");

  const TOPIC_RULES = [
    {
      key: "crime",
      file: "laws/crime.json",
      label: "Crime & Police",
      desc: "Bharatiya Nyaya Sanhita, BNSS & Bharatiya Sakshya",
      keywords: ["Nyaya Sanhita", "Suraksha Sanhita", "Sakshya"],
      tags: ["BNS", "BNSS", "BSA"]
    },
    {
      key: "cyber",
      file: "laws/cyber.json",
      label: "Cyber",
      desc: "Information Technology Act & cyber offences",
      keywords: ["Information Technology"],
      tags: ["IT Act"]
    },
    {
      key: "women",
      file: "laws/women.json",
      label: "Women & Children",
      desc: "POCSO, Domestic Violence & POSH Act",
      keywords: ["Domestic Violence", "Sexual Harassment", "Sexual Offences"],
      tags: ["POCSO", "DV", "POSH"]
    },
    {
      key: "consumer",
      file: "laws/consumer.json",
      label: "Consumer & Contracts",
      desc: "Consumer Protection Act, Indian Contract Act & redressal",
      keywords: ["Consumer Protection", "Contract"],
      tags: ["Consumer", "Contract"]
    },
    {
      key: "traffic",
      file: "laws/traffic.json",
      label: "Traffic",
      desc: "Motor Vehicles Act, licences & road rules",
      keywords: ["Motor Vehicles"],
      tags: ["MV Act"]
    },
    {
      key: "rights",
      file: "laws/rights.json",
      label: "Rights & Government",
      desc: "Constitution of India, RTI & SC/ST protections",
      keywords: ["Constitution", "Right to Information", "Scheduled Castes"],
      tags: ["Constitution", "RTI", "SC/ST"]
    },
    {
      key: "old",
      file: "laws/old.json",
      label: "Old laws (repealed)",
      desc: "IPC, CrPC & Evidence Act — replaced from 1 July 2024",
      keywords: ["Indian Penal Code", "Criminal Procedure", "Evidence Act"],
      tags: ["IPC", "CrPC", "Evidence"],
      repealed: true
    }
  ];

  const MAPPING_FILE = "laws/mapping.json";
  const REPEALED_BADGE_TEXT = "Repealed from 1 July 2024";
  const REPEALED_NOTE_TEXT = "May still apply to earlier incidents";
  const MAPPING_NOTE_TEXT = "Related section; wording and punishment may differ";
  const MAPPING_SPECS = [
    {
      code: "IPC",
      newCode: "BNS",
      oldTopicKey: "old",
      newTopicKey: "crime",
      oldActHint: "Indian Penal Code",
      newActHint: "Nyaya Sanhita",
      oldLabel: "Indian Penal Code",
      newLabel: "Bharatiya Nyaya Sanhita"
    },
    {
      code: "CrPC",
      newCode: "BNSS",
      oldTopicKey: "old",
      newTopicKey: "crime",
      oldActHint: "Criminal Procedure",
      newActHint: "Suraksha Sanhita",
      oldLabel: "Code of Criminal Procedure",
      newLabel: "Bharatiya Nagarik Suraksha Sanhita"
    },
    {
      code: "Evidence",
      newCode: "BSA",
      oldTopicKey: "old",
      newTopicKey: "crime",
      oldActHint: "Evidence Act",
      newActHint: "Sakshya",
      oldLabel: "Indian Evidence Act",
      newLabel: "Bharatiya Sakshya Adhiniyam"
    }
  ];

  const SECTIONS_PAGE_SIZE = 50;
  const LIBRARY_SPLIT_BREAKPOINT = 820;

  // Application State
  let chats = loadChats();
  let activeChatId = null;
  let editingChatId = null;
  let historyFilter = "all"; // "all" | "pinned" | "topic"
  let activeTopicFilter = "";
  let searchQuery = "";
  let autoExpandSources = false;
  let isRequestInFlight = false;
  let activeTyping = null; // { cancel: Function, finishNow: Function }
  let recognition = null;
  let isListening = false;
  let useWeb = false;
  let activeWorkspace = "chat"; // "chat" | "library"

  // Law Library State (lazy-loaded per topic on click)
  const lawDataCache = {}; // topic.key -> { [actName]: { [sectionNo]: text } }
  let mappingCache = null; // parsed laws/mapping.json
  let mappingPromise = null;
  let libraryView = "topics"; // "topics" | "topic" | "compare"
  let selectedTopic = null;
  let selectedActName = "";
  let librarySearchQuery = "";
  let libraryHomeQuery = "";
  let compareSearchQuery = "";
  let compareCodeFilter = "all";
  let visibleSectionsLimit = SECTIONS_PAGE_SIZE;
  let allVisibleExpanded = false;

  // ============================================================
  // Safe Storage Helpers
  // ============================================================

  function sanitizeChatRecord(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (typeof raw.id !== "string" || !raw.id.trim()) return null;

    const title = typeof raw.title === "string" && raw.title.trim()
      ? raw.title.trim().slice(0, MAX_CHAT_TITLE_LEN)
      : "Conversation";
    const updatedAt = typeof raw.updatedAt === "number" && isFinite(raw.updatedAt)
      ? raw.updatedAt
      : 0;
    const rawMessages = Array.isArray(raw.messages) ? raw.messages : [];
    const messages = [];

    rawMessages.forEach(function (m) {
      if (!m || typeof m !== "object") return;
      if (m.role !== "user" && m.role !== "assistant" && m.role !== "error") return;
      if (typeof m.text !== "string") return;

      const clean = { role: m.role, text: m.text };
      if (m.role === "assistant") {
        if (Array.isArray(m.sources)) clean.sources = m.sources;
        if (Array.isArray(m.steps)) clean.steps = m.steps;
        if (typeof m.elapsedMs === "number" && isFinite(m.elapsedMs)) {
          clean.elapsedMs = m.elapsedMs;
        }
        if (Array.isArray(m.web)) clean.web = m.web;
      } else if (m.role === "error" && typeof m.question === "string") {
        clean.question = m.question;
      }
      messages.push(clean);
    });

    return {
      id: raw.id,
      title: title,
      pinned: Boolean(raw.pinned),
      updatedAt: updatedAt,
      messages: messages
    };
  }

  function trimChatsToLimit(list) {
    while (list.length > MAX_CHATS) {
      // Remove oldest unpinned chat first; only remove oldest pinned if all are pinned
      let victimIdx = -1;
      let victimTime = Infinity;

      for (let i = 0; i < list.length; i += 1) {
        if (list[i].pinned) continue;
        const t = typeof list[i].updatedAt === "number" ? list[i].updatedAt : 0;
        if (t < victimTime) {
          victimTime = t;
          victimIdx = i;
        }
      }

      if (victimIdx === -1) {
        for (let j = 0; j < list.length; j += 1) {
          const t = typeof list[j].updatedAt === "number" ? list[j].updatedAt : 0;
          if (t < victimTime) {
            victimTime = t;
            victimIdx = j;
          }
        }
      }

      if (victimIdx === -1) break;
      list.splice(victimIdx, 1);
    }
  }

  function loadChats() {
    try {
      const storage = window.localStorage;
      if (!storage) return [];
      const raw = storage.getItem(STORAGE_KEY_CHATS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const valid = [];
      parsed.forEach(function (item) {
        const clean = sanitizeChatRecord(item);
        if (clean) valid.push(clean);
      });
      trimChatsToLimit(valid);
      return valid;
    } catch (_err) {
      return [];
    }
  }

  function saveChats() {
    trimChatsToLimit(chats);
    try {
      const storage = window.localStorage;
      if (!storage) return;
      storage.setItem(STORAGE_KEY_CHATS, JSON.stringify(chats));
    } catch (_err) {
      // Ignore storage quota, disabled, or privacy-mode errors gracefully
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

  function iconPencil() {
    return createIcon([
      { tag: "path", attrs: { d: "M12 20h9" } },
      { tag: "path", attrs: { d: "M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" } }
    ]);
  }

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
    showChatView();
    startNewChat();
    setActiveNavButton(newChatBtn);
    if (isMobileViewport()) closeMobileSidebar();
  });

  searchNavBtn.addEventListener("click", function () {
    showChatView();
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
    showChatView();
    historyFilter = "pinned";
    activeTopicFilter = "";
    updateFilterUI();
    renderHistoryList();
    expandSidebar(true);
    setActiveNavButton(pinnedNavBtn);
  });

  historyNavBtn.addEventListener("click", function () {
    showChatView();
    historyFilter = "all";
    activeTopicFilter = "";
    updateFilterUI();
    renderHistoryList();
    expandSidebar(true);
    setActiveNavButton(historyNavBtn);
  });

  libraryNavBtn.addEventListener("click", function () {
    openLawLibrary();
    if (isMobileViewport()) closeMobileSidebar();
  });

  libraryReturnChatBtn.addEventListener("click", function () {
    showChatView();
  });

  if (mobileTabChat) {
    mobileTabChat.addEventListener("click", function () {
      showChatView();
    });
  }

  if (mobileTabLibrary) {
    mobileTabLibrary.addEventListener("click", function () {
      openLawLibrary();
    });
  }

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

  function deleteAllChats() {
    editingChatId = null;
    chats = [];
    try {
      const storage = window.localStorage;
      if (storage) storage.removeItem(STORAGE_KEY_CHATS);
    } catch (_err) {
      // Ignore storage errors gracefully
    }
    startNewChat();
    renderHistoryList();
  }

  function confirmDeleteAllChats() {
    closeAllPopovers();
    if (document.getElementById("delete-all-confirm-overlay")) return;

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.id = "delete-all-confirm-overlay";

    const dialog = document.createElement("div");
    dialog.className = "glass-modal confirm-dialog";
    dialog.setAttribute("role", "alertdialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "delete-all-confirm-title");
    dialog.setAttribute("aria-describedby", "delete-all-confirm-desc");

    const title = document.createElement("h2");
    title.id = "delete-all-confirm-title";
    title.className = "confirm-dialog-title";
    title.textContent = "Delete all chats?";

    const desc = document.createElement("p");
    desc.id = "delete-all-confirm-desc";
    desc.className = "confirm-dialog-copy";
    desc.textContent = "This permanently removes all saved chats from this browser. This cannot be undone.";

    const actions = document.createElement("div");
    actions.className = "confirm-dialog-actions";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "confirm-btn";
    cancelBtn.textContent = "Cancel";

    const confirmBtn = document.createElement("button");
    confirmBtn.type = "button";
    confirmBtn.className = "confirm-btn is-danger";
    confirmBtn.textContent = "Delete all";

    function closeDialog() {
      document.removeEventListener("keydown", onKeyDown);
      overlay.remove();
    }

    function onKeyDown(event) {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeDialog();
      }
    }

    cancelBtn.addEventListener("click", closeDialog);
    confirmBtn.addEventListener("click", function () {
      closeDialog();
      deleteAllChats();
    });
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) closeDialog();
    });
    document.addEventListener("keydown", onKeyDown);

    actions.appendChild(cancelBtn);
    actions.appendChild(confirmBtn);
    dialog.appendChild(title);
    dialog.appendChild(desc);
    dialog.appendChild(actions);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    cancelBtn.focus();
  }

  clearHistoryBtn.addEventListener("click", confirmDeleteAllChats);

  if (deleteAllChatsBtn) {
    deleteAllChatsBtn.addEventListener("click", confirmDeleteAllChats);
  }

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

  function showChatView() {
    activeWorkspace = "chat";
    closeAllPopovers();
    stage.hidden = false;
    libraryPage.hidden = true;
    setActiveNavButton(newChatBtn);
    if (mobileTabChat && mobileTabLibrary) {
      mobileTabChat.classList.add("active");
      mobileTabChat.setAttribute("aria-selected", "true");
      mobileTabLibrary.classList.remove("active");
      mobileTabLibrary.setAttribute("aria-selected", "false");
    }
  }

  function showLibraryView() {
    activeWorkspace = "library";
    closeAllPopovers();
    stage.hidden = true;
    libraryPage.hidden = false;
    setActiveNavButton(libraryNavBtn);
    if (mobileTabChat && mobileTabLibrary) {
      mobileTabLibrary.classList.add("active");
      mobileTabLibrary.setAttribute("aria-selected", "true");
      mobileTabChat.classList.remove("active");
      mobileTabChat.setAttribute("aria-selected", "false");
    }
  }

  function askSpecterAboutSection(actName, sectionNo) {
    showChatView();
    const promptText = "Explain Section " + sectionNo + " of " + actName;
    questionInput.value = promptText;
    autoResizeTextarea();
    updateSendButtonState();
    questionInput.focus();
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeAllPopovers();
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

  function countSectionsInObject(sectionsObj) {
    if (!sectionsObj || typeof sectionsObj !== "object") return 0;
    return Object.keys(sectionsObj).length;
  }

  function countSectionsInTopic(topicData) {
    if (!topicData || typeof topicData !== "object") return 0;
    let total = 0;
    Object.keys(topicData).forEach(function (actName) {
      total += countSectionsInObject(topicData[actName]);
    });
    return total;
  }

  function formatSectionCount(count) {
    return count === 1 ? "1 section" : count.toLocaleString() + " sections";
  }

  function compareSectionKeys(a, b) {
    const matchA = String(a).match(/^(\d+)(.*)$/);
    const matchB = String(b).match(/^(\d+)(.*)$/);
    if (matchA && matchB) {
      const numDiff = parseInt(matchA[1], 10) - parseInt(matchB[1], 10);
      if (numDiff !== 0) return numDiff;
      return matchA[2].localeCompare(matchB[2], undefined, { sensitivity: "base" });
    }
    if (matchA) return -1;
    if (matchB) return 1;
    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
  }

  function makeSectionPreview(text) {
    const compact = String(text || "").replace(/\s+/g, " ").trim();
    if (compact.length <= 80) return compact;
    return compact.slice(0, 80) + "…";
  }

  function createTopicIcon(key) {
    if (key === "crime") {
      return createIcon([
        { tag: "path", attrs: { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" } }
      ]);
    }
    if (key === "cyber") {
      return createIcon([
        { tag: "rect", attrs: { x: "3", y: "4", width: "18", height: "12", rx: "2" } },
        { tag: "path", attrs: { d: "M8 20h8" } },
        { tag: "path", attrs: { d: "M12 16v4" } }
      ]);
    }
    if (key === "women") {
      return createIcon([
        { tag: "path", attrs: { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" } },
        { tag: "circle", attrs: { cx: "9", cy: "7", r: "4" } },
        { tag: "path", attrs: { d: "M22 21v-2a4 4 0 0 0-3-3.87" } },
        { tag: "path", attrs: { d: "M16 3.13a4 4 0 0 1 0 7.75" } }
      ]);
    }
    if (key === "consumer") {
      return createIcon([
        { tag: "path", attrs: { d: "M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" } },
        { tag: "path", attrs: { d: "M3 6h18" } },
        { tag: "path", attrs: { d: "M16 10a4 4 0 0 1-8 0" } }
      ]);
    }
    if (key === "traffic") {
      return createIcon([
        { tag: "path", attrs: { d: "M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2-5H8L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2" } },
        { tag: "circle", attrs: { cx: "7", cy: "17", r: "2" } },
        { tag: "circle", attrs: { cx: "17", cy: "17", r: "2" } }
      ]);
    }
    if (key === "old") {
      return createIcon([
        { tag: "path", attrs: { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" } },
        { tag: "path", attrs: { d: "M3 3v5h5" } },
        { tag: "path", attrs: { d: "M12 7v5l4 2" } }
      ]);
    }
    return createIcon([
      { tag: "path", attrs: { d: "M3 21h18" } },
      { tag: "path", attrs: { d: "M5 21V7l7-4 7 4v14" } },
      { tag: "path", attrs: { d: "M9 21v-6h6v6" } }
    ]);
  }

  function iconCompare() {
    return createIcon([
      { tag: "path", attrs: { d: "m16 3 4 4-4 4" } },
      { tag: "path", attrs: { d: "M20 7H4" } },
      { tag: "path", attrs: { d: "m8 21-4-4 4-4" } },
      { tag: "path", attrs: { d: "M4 17h16" } }
    ]);
  }

  function createRepealedBadge(compact) {
    const badge = document.createElement("span");
    badge.className = "law-repealed-badge" + (compact ? " is-compact" : "");
    badge.textContent = REPEALED_BADGE_TEXT;
    return badge;
  }

  function createRepealedNotice() {
    const note = document.createElement("div");
    note.className = "law-repealed-notice";
    note.setAttribute("role", "note");
    note.appendChild(createRepealedBadge(false));
    const text = document.createElement("span");
    text.className = "law-repealed-note-text";
    text.textContent = REPEALED_NOTE_TEXT;
    note.appendChild(text);
    return note;
  }

  function loadMappingData() {
    if (mappingCache) return Promise.resolve(mappingCache);
    if (mappingPromise) return mappingPromise;

    mappingPromise = fetch(MAPPING_FILE)
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Could not load " + MAPPING_FILE + " (" + response.status + ")");
        }
        return response.json();
      })
      .then(function (data) {
        if (!data || typeof data !== "object") {
          throw new Error("Invalid data format in " + MAPPING_FILE);
        }
        mappingCache = data;
        return data;
      })
      .catch(function (err) {
        mappingPromise = null;
        throw err;
      });

    return mappingPromise;
  }

  function detectMappingForAct(actName) {
    const lower = String(actName || "").toLowerCase();
    for (let i = 0; i < MAPPING_SPECS.length; i += 1) {
      const spec = MAPPING_SPECS[i];
      if (lower.includes(spec.oldActHint.toLowerCase())) {
        return { spec: spec, side: "old" };
      }
      if (lower.includes(spec.newActHint.toLowerCase())) {
        return { spec: spec, side: "new" };
      }
    }
    return null;
  }

  function getMappedLinks(actName, secKey) {
    if (!mappingCache) return [];
    const info = detectMappingForAct(actName);
    if (!info) return [];

    const sectionMap = mappingCache[info.spec.code];
    if (!sectionMap || typeof sectionMap !== "object") return [];

    const targetUpper = String(secKey || "").trim().toUpperCase();
    if (!targetUpper) return [];

    const links = [];
    Object.keys(sectionMap).forEach(function (oldSecRaw) {
      const oldSec = String(oldSecRaw).trim();
      const newSec = String(sectionMap[oldSecRaw] || "").trim();
      if (!oldSec || !newSec) return;

      if (info.side === "old" && oldSec.toUpperCase() === targetUpper) {
        links.push({
          label: "Now " + info.spec.newCode + " " + newSec,
          targetTopicKey: info.spec.newTopicKey,
          targetActHint: info.spec.newActHint,
          targetSection: newSec,
          sortKey: newSec
        });
      } else if (info.side === "new" && newSec.toUpperCase() === targetUpper) {
        links.push({
          label: "Was " + info.spec.code + " " + oldSec,
          targetTopicKey: info.spec.oldTopicKey,
          targetActHint: info.spec.oldActHint,
          targetSection: oldSec,
          sortKey: oldSec
        });
      }
    });

    links.sort(function (a, b) {
      return compareSectionKeys(a.sortKey, b.sortKey);
    });
    return links;
  }

  function findActNameByHint(topicData, actHint) {
    const hintLower = String(actHint || "").toLowerCase();
    const names = Object.keys(topicData || {});
    for (let i = 0; i < names.length; i += 1) {
      if (names[i].toLowerCase().includes(hintLower)) return names[i];
    }
    return "";
  }

  function findSectionKeyCaseInsensitive(sectionsObj, targetSection) {
    if (!sectionsObj || typeof sectionsObj !== "object") return "";
    if (sectionsObj[targetSection] !== undefined) return targetSection;
    const targetUpper = String(targetSection || "").trim().toUpperCase();
    const keys = Object.keys(sectionsObj);
    for (let i = 0; i < keys.length; i += 1) {
      if (keys[i].trim().toUpperCase() === targetUpper) return keys[i];
    }
    return "";
  }

  function showMappingNavError(message, retryFn) {
    clearLibraryContent();
    const errCard = document.createElement("div");
    errCard.className = "error-card";
    errCard.setAttribute("role", "alert");

    const errContent = document.createElement("div");
    errContent.className = "error-card-content";
    errContent.appendChild(iconAlert());

    const msg = document.createElement("span");
    msg.textContent = message;
    errContent.appendChild(msg);
    errCard.appendChild(errContent);

    if (retryFn) {
      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "retry-btn";
      retryBtn.textContent = "Retry";
      retryBtn.addEventListener("click", retryFn);
      errCard.appendChild(retryBtn);
    }

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "retry-btn";
    backBtn.textContent = "Law Library";
    backBtn.addEventListener("click", renderLibraryTopics);
    errCard.appendChild(backBtn);

    libraryPageContent.appendChild(errCard);
  }

  async function openMappedSection(targetTopicKey, targetActHint, targetSection) {
    const targetTopic = TOPIC_RULES.find(function (rule) {
      return rule.key === targetTopicKey;
    });
    if (!targetTopic) return;

    selectedTopic = targetTopic;
    libraryView = "topic";
    librarySearchQuery = "";
    visibleSectionsLimit = SECTIONS_PAGE_SIZE;

    if (!lawDataCache[targetTopic.key]) {
      renderBreadcrumbs([
        { label: "Law Library", onClick: renderLibraryTopics },
        { label: targetTopic.label }
      ]);
      clearLibraryContent();
      const loadingBox = document.createElement("div");
      loadingBox.className = "library-loading-box";
      const loader = createLoadingIndicator();
      if (loader.lastChild) loader.lastChild.textContent = "Loading " + targetTopic.label + "…";
      loadingBox.appendChild(loader);
      libraryPageContent.appendChild(loadingBox);

      try {
        const response = await fetch(targetTopic.file);
        if (!response.ok) {
          throw new Error("Could not load " + targetTopic.file + " (" + response.status + ")");
        }
        const data = await response.json();
        if (!data || typeof data !== "object") {
          throw new Error("Invalid data format in " + targetTopic.file);
        }
        lawDataCache[targetTopic.key] = data;
      } catch (err) {
        const detail = err && err.message ? " (" + err.message + ")" : "";
        const msg =
          window.location.protocol === "file:"
            ? "Cannot load " + targetTopic.file + " from a file:// URL. Open the app through your FastAPI server."
            : "Could not load " + targetTopic.file + detail + ".";
        showMappingNavError(msg, function () {
          openMappedSection(targetTopicKey, targetActHint, targetSection);
        });
        return;
      }
    }

    const topicData = lawDataCache[targetTopic.key];
    const actName = findActNameByHint(topicData, targetActHint);
    if (!actName) {
      renderLibrarySplit(targetTopic, "", "");
      return;
    }

    const secKey = findSectionKeyCaseInsensitive(topicData[actName], targetSection);
    if (!secKey) {
      renderLibrarySplit(targetTopic, actName, "");
      const container = document.getElementById("library-sections-container");
      if (container) {
        const notice = document.createElement("div");
        notice.className = "mapping-missing-note";
        notice.setAttribute("role", "status");
        notice.textContent = formatSectionLabel(actName, targetSection) + " is not available in " + actName + ".";
        container.insertBefore(notice, container.firstChild);
      }
      return;
    }

    renderLibrarySplit(targetTopic, actName, secKey);
  }

  function populateMappingLinksInto(slot, actName, secKey, includeNote) {
    if (!slot || !slot.isConnected) return;
    while (slot.firstChild) slot.removeChild(slot.firstChild);

    const links = getMappedLinks(actName, secKey);
    if (links.length === 0) {
      slot.hidden = true;
      return;
    }

    slot.hidden = false;
    const row = document.createElement("div");
    row.className = "mapping-links-row";

    links.forEach(function (link) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mapping-link-pill";
      const txt = document.createElement("span");
      txt.textContent = link.label;
      btn.appendChild(txt);
      btn.appendChild(
        createIcon([{ tag: "path", attrs: { d: "M7 17 17 7" } }, { tag: "path", attrs: { d: "M7 7h10v10" } }], 12)
      );
      btn.addEventListener("click", function (event) {
        event.stopPropagation();
        openMappedSection(link.targetTopicKey, link.targetActHint, link.targetSection);
      });
      row.appendChild(btn);
    });

    slot.appendChild(row);

    if (includeNote) {
      const note = document.createElement("span");
      note.className = "mapping-disclaimer-inline";
      note.textContent = MAPPING_NOTE_TEXT;
      slot.appendChild(note);
    }
  }

  function attachMappingSlot(slot, actName, secKey, includeNote) {
    if (!detectMappingForAct(actName)) {
      slot.hidden = true;
      return;
    }
    if (mappingCache) {
      populateMappingLinksInto(slot, actName, secKey, includeNote);
    } else {
      slot.hidden = true;
      loadMappingData()
        .then(function () {
          populateMappingLinksInto(slot, actName, secKey, includeNote);
        })
        .catch(function () {
          // Silently omit mapping badges if mapping.json is unavailable
        });
    }
  }

  function iconArrowRight() {
    return createIcon([
      { tag: "path", attrs: { d: "M5 12h14" } },
      { tag: "path", attrs: { d: "m12 5 7 7-7 7" } }
    ]);
  }

  function clearLibraryContent() {
    while (libraryPageContent.firstChild) {
      libraryPageContent.removeChild(libraryPageContent.firstChild);
    }
  }

  function renderBreadcrumbs(items) {
    while (libraryBreadcrumbs.firstChild) {
      libraryBreadcrumbs.removeChild(libraryBreadcrumbs.firstChild);
    }

    items.forEach(function (item, idx) {
      if (idx > 0) {
        const sep = document.createElement("span");
        sep.className = "library-crumb-sep";
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "›";
        libraryBreadcrumbs.appendChild(sep);
      }

      if (item.onClick && idx < items.length - 1) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "library-crumb-btn";
        btn.textContent = item.label;
        btn.addEventListener("click", item.onClick);
        libraryBreadcrumbs.appendChild(btn);
      } else {
        const span = document.createElement("span");
        span.className = "library-crumb-current";
        span.textContent = item.label;
        span.title = item.label;
        libraryBreadcrumbs.appendChild(span);
      }
    });
  }

  function isNarrowLibraryViewport() {
    return window.innerWidth <= LIBRARY_SPLIT_BREAKPOINT;
  }

  function openLawLibrary(initialTopicLabel) {
    showLibraryView();
    if (initialTopicLabel) {
      const matched = TOPIC_RULES.find(function (rule) {
        return rule.label === initialTopicLabel;
      });
      if (matched) {
        loadAndOpenTopic(matched);
        return;
      }
    }
    if (libraryView === "compare") {
      openOldVsNewView();
    } else if (libraryView === "topic" && selectedTopic && lawDataCache[selectedTopic.key]) {
      renderLibrarySplit(selectedTopic, selectedActName);
    } else {
      renderLibraryTopics();
    }
  }

  function renderTopicsModal() {
    if (activeWorkspace === "library" && libraryView === "topics") {
      renderLibraryTopics();
    }
  }

  function renderLibraryTopics() {
    libraryView = "topics";
    selectedTopic = null;
    selectedActName = "";
    librarySearchQuery = "";
    visibleSectionsLimit = SECTIONS_PAGE_SIZE;
    allVisibleExpanded = false;

    libraryPage.classList.add("is-root-view");
    renderBreadcrumbs([]);
    clearLibraryContent();

    const hero = document.createElement("div");
    hero.className = "library-page-hero is-home";

    const h1 = document.createElement("h1");
    h1.className = "library-page-title";
    h1.textContent = "Law Library";

    const sub = document.createElement("p");
    sub.className = "library-page-subtitle";
    sub.textContent = "Browse Indian statutes by topic and section.";

    const homeSearchWrap = document.createElement("div");
    homeSearchWrap.className = "library-search-wrap library-home-search-wrap";
    homeSearchWrap.appendChild(
      createIcon([
        { tag: "circle", attrs: { cx: "11", cy: "11", r: "7" } },
        { tag: "path", attrs: { d: "m20 20-3.5-3.5" } }
      ])
    );

    const homeSearchInput = document.createElement("input");
    homeSearchInput.type = "search";
    homeSearchInput.className = "library-search-input";
    homeSearchInput.placeholder = "Filter topics or section (e.g. 420, RTI)…";
    homeSearchInput.setAttribute("aria-label", "Filter topics or mapped sections");
    homeSearchInput.autocomplete = "off";
    homeSearchInput.value = libraryHomeQuery;
    homeSearchWrap.appendChild(homeSearchInput);

    const quickResultsBox = document.createElement("div");
    quickResultsBox.className = "library-quick-results";
    quickResultsBox.hidden = true;

    hero.appendChild(h1);
    hero.appendChild(sub);
    hero.appendChild(homeSearchWrap);
    hero.appendChild(quickResultsBox);
    libraryPageContent.appendChild(hero);

    // Clean, minimal Old vs New row
    const compareBanner = document.createElement("button");
    compareBanner.type = "button";
    compareBanner.className = "library-compare-banner";

    const compareLeft = document.createElement("div");
    compareLeft.className = "library-compare-banner-left";

    const compareIcon = document.createElement("div");
    compareIcon.className = "library-topic-icon";
    compareIcon.appendChild(iconCompare());

    const compareText = document.createElement("div");
    compareText.className = "library-compare-banner-text";

    const compareTitle = document.createElement("span");
    compareTitle.className = "library-topic-title";
    compareTitle.textContent = "Old vs New";

    const compareDesc = document.createElement("span");
    compareDesc.className = "library-topic-desc";
    compareDesc.textContent = "Compare IPC, CrPC & Evidence with BNS, BNSS & BSA.";

    compareText.appendChild(compareTitle);
    compareText.appendChild(compareDesc);
    compareLeft.appendChild(compareIcon);
    compareLeft.appendChild(compareText);

    const compareAction = document.createElement("span");
    compareAction.className = "library-compare-banner-cta";
    const compareCtaText = document.createElement("span");
    compareCtaText.textContent = "Open table";
    compareAction.appendChild(compareCtaText);
    const compareArrow = document.createElement("span");
    compareArrow.className = "library-topic-arrow";
    compareArrow.appendChild(iconArrowRight());
    compareAction.appendChild(compareArrow);

    compareBanner.appendChild(compareLeft);
    compareBanner.appendChild(compareAction);
    compareBanner.addEventListener("click", openOldVsNewView);
    libraryPageContent.appendChild(compareBanner);

    const grid = document.createElement("div");
    grid.className = "library-topics-grid";
    const cardEntries = [];

    const emptySearchNote = document.createElement("div");
    emptySearchNote.className = "library-status";
    emptySearchNote.hidden = true;

    TOPIC_RULES.forEach(function (rule) {
      const cached = lawDataCache[rule.key];
      const count = cached ? countSectionsInTopic(cached) : null;

      const card = document.createElement("button");
      card.type = "button";
      card.className = "library-topic-card" + (rule.repealed ? " is-repealed" : "");

      const topRow = document.createElement("div");
      topRow.className = "library-topic-top";

      const iconBox = document.createElement("div");
      iconBox.className = "library-topic-icon";
      iconBox.appendChild(createTopicIcon(rule.key));
      topRow.appendChild(iconBox);

      if (rule.repealed) {
        topRow.appendChild(createRepealedBadge(true));
      }

      const body = document.createElement("div");
      body.className = "library-topic-body";

      const title = document.createElement("span");
      title.className = "library-topic-title";
      title.textContent = rule.label;

      const desc = document.createElement("span");
      desc.className = "library-topic-desc";
      desc.textContent = rule.desc;

      body.appendChild(title);
      body.appendChild(desc);

      if (rule.repealed) {
        const noteEl = document.createElement("span");
        noteEl.className = "library-topic-repealed-note";
        noteEl.textContent = REPEALED_NOTE_TEXT;
        body.appendChild(noteEl);
      }

      const footer = document.createElement("div");
      footer.className = "library-topic-footer";

      const footerLabel = document.createElement("span");
      footerLabel.textContent = count !== null ? formatSectionCount(count) : "Explore acts";

      const arrow = document.createElement("span");
      arrow.className = "library-topic-arrow";
      arrow.appendChild(iconArrowRight());

      footer.appendChild(footerLabel);
      footer.appendChild(arrow);

      card.appendChild(topRow);
      card.appendChild(body);
      card.appendChild(footer);

      card.addEventListener("click", function () {
        loadAndOpenTopic(rule);
      });

      grid.appendChild(card);
      cardEntries.push({
        card: card,
        searchBlob: [
          rule.label,
          rule.desc,
          (rule.keywords || []).join(" "),
          (rule.tags || []).join(" ")
        ].join(" ").toLowerCase()
      });
    });

    libraryPageContent.appendChild(grid);
    libraryPageContent.appendChild(emptySearchNote);

    const footerNote = document.createElement("div");
    footerNote.className = "library-home-verify-note";
    footerNote.setAttribute("role", "note");
    footerNote.appendChild(iconAlert());
    const footerNoteText = document.createElement("span");
    footerNoteText.textContent = "Text extracted from PDFs; verify with India Code.";
    footerNote.appendChild(footerNoteText);
    libraryPageContent.appendChild(footerNote);

    function applyHomeFilter() {
      const q = libraryHomeQuery.trim().toLowerCase();
      let visibleTopics = 0;

      cardEntries.forEach(function (entry) {
        const match = !q || entry.searchBlob.includes(q);
        entry.card.hidden = !match;
        if (match) visibleTopics += 1;
      });

      while (quickResultsBox.firstChild) quickResultsBox.removeChild(quickResultsBox.firstChild);
      let mappingHits = 0;

      if (q && mappingCache) {
        const hits = buildCompareRows().filter(function (row) {
          return row.searchBlob.includes(q);
        });
        mappingHits = hits.length;

        if (hits.length > 0) {
          const head = document.createElement("div");
          head.className = "library-quick-head";
          const headTitle = document.createElement("span");
          headTitle.textContent = "Mapped sections";
          const headNote = document.createElement("span");
          headNote.className = "mapping-disclaimer-inline";
          headNote.textContent = MAPPING_NOTE_TEXT;
          head.appendChild(headTitle);
          head.appendChild(headNote);
          quickResultsBox.appendChild(head);

          const pills = document.createElement("div");
          pills.className = "library-quick-pills";
          hits.slice(0, 6).forEach(function (row) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "mapping-link-pill";
            const label = document.createElement("span");
            label.textContent = row.spec.code + " " + row.oldSection + " → " + row.spec.newCode + " " + row.newSection;
            btn.appendChild(label);
            btn.addEventListener("click", function () {
              openMappedSection(row.spec.newTopicKey, row.spec.newActHint, row.newSection);
            });
            pills.appendChild(btn);
          });
          if (hits.length > 6) {
            const allBtn = document.createElement("button");
            allBtn.type = "button";
            allBtn.className = "library-quick-more";
            allBtn.textContent = "View all " + hits.length + " in Old vs New";
            allBtn.addEventListener("click", function () {
              compareSearchQuery = libraryHomeQuery.trim();
              compareCodeFilter = "all";
              openOldVsNewView();
            });
            pills.appendChild(allBtn);
          }
          quickResultsBox.appendChild(pills);
          quickResultsBox.hidden = false;
        } else {
          quickResultsBox.hidden = true;
        }
      } else {
        quickResultsBox.hidden = true;
      }

      if (q && visibleTopics === 0 && mappingHits === 0) {
        emptySearchNote.textContent = "No topics or mapped sections match \"" + libraryHomeQuery.trim() + "\".";
        emptySearchNote.hidden = false;
      } else {
        emptySearchNote.hidden = true;
      }
    }

    homeSearchInput.addEventListener("input", function () {
      libraryHomeQuery = homeSearchInput.value;
      applyHomeFilter();
    });

    if (mappingCache) {
      applyHomeFilter();
    } else {
      loadMappingData()
        .then(function () {
          if (homeSearchInput.isConnected && libraryHomeQuery.trim()) {
            applyHomeFilter();
          }
        })
        .catch(function () {
          // Omit mapping quick-jumps silently if mapping.json is unavailable
        });
    }

    libraryPage.scrollTop = 0;
  }

  function buildCompareRows() {
    if (!mappingCache) return [];
    const rows = [];
    MAPPING_SPECS.forEach(function (spec) {
      const sectionMap = mappingCache[spec.code];
      if (!sectionMap || typeof sectionMap !== "object") return;
      Object.keys(sectionMap)
        .sort(compareSectionKeys)
        .forEach(function (oldSecRaw) {
          const oldSec = String(oldSecRaw).trim();
          const newSec = String(sectionMap[oldSecRaw] || "").trim();
          if (!oldSec || !newSec) return;
          rows.push({
            spec: spec,
            oldSection: oldSec,
            newSection: newSec,
            searchBlob: (
              spec.code + " " + oldSec + " " +
              spec.newCode + " " + newSec + " " +
              spec.oldLabel + " " + spec.newLabel
            ).toLowerCase()
          });
        });
    });
    return rows;
  }

  function populateCompareTable(tbody, countEl, rows) {
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

    const q = compareSearchQuery.trim().toLowerCase();
    const filtered = rows.filter(function (row) {
      if (compareCodeFilter !== "all" && row.spec.code !== compareCodeFilter) return false;
      if (!q) return true;
      return row.searchBlob.includes(q);
    });

    countEl.textContent = filtered.length === 1
      ? "1 mapping"
      : filtered.length.toLocaleString() + " mappings";

    if (filtered.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 3;
      td.className = "compare-empty-cell";
      td.textContent = q
        ? "No mappings match \"" + compareSearchQuery.trim() + "\"."
        : "No mappings found.";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    filtered.forEach(function (row) {
      const tr = document.createElement("tr");

      const codeTd = document.createElement("td");
      codeTd.className = "compare-code-cell";
      const codePill = document.createElement("span");
      codePill.className = "compare-code-pill";
      codePill.textContent = row.spec.code + " → " + row.spec.newCode;
      codeTd.appendChild(codePill);

      const oldTd = document.createElement("td");
      const oldBtn = document.createElement("button");
      oldBtn.type = "button";
      oldBtn.className = "compare-section-btn is-old";
      oldBtn.textContent = row.spec.code + " " + row.oldSection;
      oldBtn.addEventListener("click", function () {
        openMappedSection(row.spec.oldTopicKey, row.spec.oldActHint, row.oldSection);
      });
      oldTd.appendChild(oldBtn);

      const newTd = document.createElement("td");
      const newBtn = document.createElement("button");
      newBtn.type = "button";
      newBtn.className = "compare-section-btn is-new";
      newBtn.textContent = row.spec.newCode + " " + row.newSection;
      newBtn.addEventListener("click", function () {
        openMappedSection(row.spec.newTopicKey, row.spec.newActHint, row.newSection);
      });
      newTd.appendChild(newBtn);

      tr.appendChild(codeTd);
      tr.appendChild(oldTd);
      tr.appendChild(newTd);
      tbody.appendChild(tr);
    });
  }

  function renderCompareView() {
    libraryView = "compare";
    selectedTopic = null;
    selectedActName = "";
    selectedSectionKey = "";
    libraryPage.classList.remove("is-root-view");

    renderBreadcrumbs([
      { label: "Law Library", onClick: renderLibraryTopics },
      { label: "Old vs New" }
    ]);
    clearLibraryContent();

    const hero = document.createElement("div");
    hero.className = "library-page-hero compare-hero";

    const h1 = document.createElement("h1");
    h1.className = "library-page-title";
    h1.textContent = "Old vs New";

    const sub = document.createElement("p");
    sub.className = "library-page-subtitle";
    sub.textContent = "Verified section comparison between repealed codes and the new criminal laws.";

    hero.appendChild(h1);
    hero.appendChild(sub);
    libraryPageContent.appendChild(hero);

    const disclaimer = document.createElement("div");
    disclaimer.className = "compare-disclaimer-banner";
    disclaimer.setAttribute("role", "note");
    disclaimer.appendChild(iconAlert());
    const discBody = document.createElement("div");
    discBody.className = "compare-disclaimer-text";
    const discMain = document.createElement("span");
    discMain.textContent = MAPPING_NOTE_TEXT + ".";
    const discSub = document.createElement("span");
    discSub.className = "compare-disclaimer-sub";
    discSub.textContent = REPEALED_BADGE_TEXT + " · " + REPEALED_NOTE_TEXT + ".";
    discBody.appendChild(discMain);
    discBody.appendChild(discSub);
    disclaimer.appendChild(discBody);
    libraryPageContent.appendChild(disclaimer);

    const rows = buildCompareRows();

    const toolbar = document.createElement("div");
    toolbar.className = "compare-toolbar";

    const searchWrap = document.createElement("div");
    searchWrap.className = "library-search-wrap compare-search-wrap";
    searchWrap.appendChild(
      createIcon([
        { tag: "circle", attrs: { cx: "11", cy: "11", r: "7" } },
        { tag: "path", attrs: { d: "m20 20-3.5-3.5" } }
      ])
    );

    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "library-search-input";
    searchInput.placeholder = "Search code or section (e.g. IPC 420, BNS 303, 65B)…";
    searchInput.setAttribute("aria-label", "Search Old vs New mappings");
    searchInput.autocomplete = "off";
    searchInput.value = compareSearchQuery;
    searchWrap.appendChild(searchInput);

    const countEl = document.createElement("span");
    countEl.className = "library-card-count compare-count-pill";

    const filterRow = document.createElement("div");
    filterRow.className = "compare-filter-row";
    filterRow.setAttribute("role", "group");
    filterRow.setAttribute("aria-label", "Filter by law code");

    const filterButtons = [];
    const filterOptions = [{ key: "all", label: "All" }];
    MAPPING_SPECS.forEach(function (spec) {
      if (mappingCache && mappingCache[spec.code]) {
        filterOptions.push({ key: spec.code, label: spec.code + " → " + spec.newCode });
      }
    });

    const tableWrap = document.createElement("div");
    tableWrap.className = "compare-table-wrap";

    const table = document.createElement("table");
    table.className = "compare-table";

    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    ["Law", "Old section (repealed)", "New section"].forEach(function (heading) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = heading;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);

    const tbody = document.createElement("tbody");

    table.appendChild(thead);
    table.appendChild(tbody);
    tableWrap.appendChild(table);

    filterOptions.forEach(function (opt) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "compare-filter-chip" + (compareCodeFilter === opt.key ? " active" : "");
      btn.textContent = opt.label;
      btn.setAttribute("aria-pressed", String(compareCodeFilter === opt.key));
      btn.addEventListener("click", function () {
        compareCodeFilter = opt.key;
        filterButtons.forEach(function (entry) {
          const isActive = entry.key === compareCodeFilter;
          entry.btn.classList.toggle("active", isActive);
          entry.btn.setAttribute("aria-pressed", String(isActive));
        });
        populateCompareTable(tbody, countEl, rows);
      });
      filterButtons.push({ key: opt.key, btn: btn });
      filterRow.appendChild(btn);
    });

    searchInput.addEventListener("input", function () {
      compareSearchQuery = searchInput.value;
      populateCompareTable(tbody, countEl, rows);
    });

    toolbar.appendChild(searchWrap);
    toolbar.appendChild(countEl);
    libraryPageContent.appendChild(toolbar);
    libraryPageContent.appendChild(filterRow);
    libraryPageContent.appendChild(tableWrap);

    populateCompareTable(tbody, countEl, rows);
    libraryPage.scrollTop = 0;
  }

  async function openOldVsNewView() {
    libraryView = "compare";
    selectedTopic = null;
    selectedActName = "";
    selectedSectionKey = "";
    libraryPage.classList.remove("is-root-view");

    renderBreadcrumbs([
      { label: "Law Library", onClick: renderLibraryTopics },
      { label: "Old vs New" }
    ]);

    if (mappingCache) {
      renderCompareView();
      return;
    }

    clearLibraryContent();
    const loadingBox = document.createElement("div");
    loadingBox.className = "library-loading-box";
    const loader = createLoadingIndicator();
    if (loader.lastChild) loader.lastChild.textContent = "Loading Old vs New mappings…";
    loadingBox.appendChild(loader);
    libraryPageContent.appendChild(loadingBox);

    try {
      await loadMappingData();
      if (libraryView === "compare") {
        renderCompareView();
      }
    } catch (err) {
      if (libraryView === "compare") {
        const detail = err && err.message ? " (" + err.message + ")" : "";
        const msg =
          window.location.protocol === "file:"
            ? "Cannot load " + MAPPING_FILE + " from a file:// URL. Open the app through your FastAPI server."
            : "Could not load " + MAPPING_FILE + detail + ". Check that the file is served at /" + MAPPING_FILE + " and retry.";
        showMappingNavError(msg, openOldVsNewView);
      }
    }
  }

  async function loadAndOpenTopic(topic) {
    selectedTopic = topic;
    selectedActName = "";
    libraryView = "topic";
    librarySearchQuery = "";
    visibleSectionsLimit = SECTIONS_PAGE_SIZE;
    allVisibleExpanded = false;
    libraryPage.classList.remove("is-root-view");

    renderBreadcrumbs([
      { label: "Law Library", onClick: renderLibraryTopics },
      { label: topic.label }
    ]);

    if (lawDataCache[topic.key]) {
      const actNames = Object.keys(lawDataCache[topic.key]);
      const defaultAct = !isNarrowLibraryViewport() && actNames.length > 0 ? actNames[0] : "";
      renderLibrarySplit(topic, defaultAct);
      return;
    }

    clearLibraryContent();
    const loadingBox = document.createElement("div");
    loadingBox.className = "library-loading-box";
    const loader = createLoadingIndicator();
    if (loader.lastChild) loader.lastChild.textContent = "Loading " + topic.label + "…";
    loadingBox.appendChild(loader);
    libraryPageContent.appendChild(loadingBox);

    try {
      const response = await fetch(topic.file);
      if (!response.ok) {
        throw new Error("Could not load " + topic.file + " (" + response.status + ")");
      }
      const data = await response.json();
      if (!data || typeof data !== "object") {
        throw new Error("Invalid data format in " + topic.file);
      }
      lawDataCache[topic.key] = data;

      if (libraryView === "topic" && selectedTopic && selectedTopic.key === topic.key) {
        const actNames = Object.keys(data);
        const defaultAct = !isNarrowLibraryViewport() && actNames.length > 0 ? actNames[0] : "";
        renderLibrarySplit(topic, defaultAct);
      }
    } catch (err) {
      if (libraryView === "topic" && selectedTopic && selectedTopic.key === topic.key) {
        clearLibraryContent();
        const errCard = document.createElement("div");
        errCard.className = "error-card";
        errCard.setAttribute("role", "alert");

        const errContent = document.createElement("div");
        errContent.className = "error-card-content";
        errContent.appendChild(iconAlert());

        const msg = document.createElement("span");
        if (window.location.protocol === "file:") {
          msg.textContent = "Cannot load " + topic.file + " from a file:// URL. Open the app through your FastAPI server (e.g. http://localhost:8000).";
        } else {
          const detail = err && err.message ? " (" + err.message + ")" : "";
          msg.textContent = "Could not load " + topic.file + detail + ". Check that the file is served at /" + topic.file + " and retry.";
        }
        errContent.appendChild(msg);
        errCard.appendChild(errContent);

        const retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.className = "retry-btn";
        retryBtn.textContent = "Retry";
        retryBtn.addEventListener("click", function () {
          loadAndOpenTopic(topic);
        });
        errCard.appendChild(retryBtn);

        libraryPageContent.appendChild(errCard);
      }
    }
  }

  // ============================================================
  // Reader Text Formatting & Search Highlighting (textContent only)
  // ============================================================

  const READER_SIZE_KEY = "specter_reader_size";
  const READER_SIZES = ["compact", "normal", "comfort"];
  let readerSize = "normal";
  try {
    const savedSize = window.localStorage.getItem(READER_SIZE_KEY);
    if (savedSize && READER_SIZES.indexOf(savedSize) !== -1) readerSize = savedSize;
  } catch (_e) { /* ignore storage errors */ }

  let selectedSectionKey = "";

  function isConstitutionAct(actName) {
    return /constitution/i.test(String(actName || ""));
  }

  function formatSectionLabel(actName, secKey) {
    return (isConstitutionAct(actName) ? "Article " : "Section ") + secKey;
  }

  function formatShortRef(actName, secKey) {
    return (isConstitutionAct(actName) ? "Art. " : "§ ") + secKey;
  }

  function splitActYear(actName) {
    const raw = String(actName || "").trim();
    const m = raw.match(/^(.*?),?\s+(\d{4})$/);
    if (m) return { name: m[1].trim(), year: m[2] };
    return { name: raw, year: "" };
  }

  function splitSectionTitleAndBody(secKey, rawText) {
    const text = String(rawText || "").replace(/\r\n/g, "\n").trim();
    if (!text) return { title: "", body: "" };

    const escapedKey = String(secKey).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const prefixRe = new RegExp("^(?:\\d+\\[)?\\s*" + escapedKey + "\\s*\\.\\s*");
    const withoutNum = text.replace(prefixRe, "");

    const dashMatch = withoutNum.match(/^([\s\S]{2,220}?\.)\s*(?:—|–|--)\s*([\s\S]*)$/);
    if (dashMatch) {
      const cleanTitle = dashMatch[1]
        .replace(/-\s*\n\s*(?=[a-z])/g, "-")
        .replace(/\n+/g, " ")
        .replace(/^\d+\[/, "")
        .replace(/\]$/, "")
        .replace(/\s{2,}/g, " ")
        .replace(/\.$/, "")
        .trim();
      return { title: cleanTitle, body: dashMatch[2].trim() };
    }

    return { title: "", body: text };
  }

  function parseStatuteBlocks(bodyText) {
    const rawLines = String(bodyText || "").replace(/\r\n/g, "\n").split("\n");
    const blocks = [];
    let current = null;
    let lastAlphaCode = 0;

    function flush() {
      if (!current) return;
      const joined = current.text
        .replace(/-\s*\n\s*(?=[a-z])/g, "-")
        .replace(/\n+/g, " ")
        .replace(/\s{2,}/g, " ")
        .trim();
      if (joined || current.marker) {
        blocks.push({ kind: current.kind, marker: current.marker || "", text: joined });
      }
      current = null;
    }

    for (let i = 0; i < rawLines.length; i += 1) {
      const line = rawLines[i].trim();
      if (!line) {
        flush();
        continue;
      }

      if (
        /^\d{1,4}\s+THE\s+CONSTITUTION\s+OF\s+INDIA$/i.test(line) ||
        /^\(Part\s+[IVXLC]+[\s\S]{0,60}\)$/i.test(line)
      ) {
        flush();
        blocks.push({ kind: "page-marker", marker: "", text: line });
        continue;
      }

      if (
        /^\(w\.e\.f\.[^)]*\)\.?$/i.test(line) ||
        /^\d+\.\s+(?:1st|Ins\.|Subs\.|Omitted|Sub-clause|Art\.|Cl\.|The word|Certain words|Added|Rep\.|Extended|Notification)/i.test(line)
      ) {
        flush();
        current = { kind: "footnote", marker: "", text: line };
        continue;
      }

      // Sub-section: (1), (1A), (2), (4B)
      const subMatch = line.match(/^(\d+\[|\*)?(\(\d+[A-Z]?\))\s+([\s\S]+)$/);
      if (subMatch) {
        flush();
        lastAlphaCode = 0;
        current = {
          kind: "subsection",
          marker: (subMatch[1] || "") + subMatch[2],
          text: subMatch[3]
        };
        continue;
      }

      // Roman sub-clauses: (i), (ii), (iii), (iv), (v), ...
      // Distinguish single-letter clause (i) following (h), or (v) following (u)
      const romanMatch = line.match(/^(\d+\[)?(\((?:xii|xi|ix|viii|vii|vi|iv|iii|ii|i|v|x)\))\s+([\s\S]+)$/i);
      if (romanMatch) {
        const inner = romanMatch[2].slice(1, -1).toLowerCase();
        const isNextAlpha =
          (inner === "i" && lastAlphaCode === 104) ||
          (inner === "v" && lastAlphaCode === 117) ||
          (inner === "x" && lastAlphaCode === 119);
        flush();
        if (isNextAlpha) {
          lastAlphaCode = inner.charCodeAt(0);
          current = {
            kind: "clause",
            marker: (romanMatch[1] || "") + romanMatch[2],
            text: romanMatch[3]
          };
        } else {
          current = {
            kind: "subclause",
            marker: (romanMatch[1] || "") + romanMatch[2],
            text: romanMatch[3]
          };
        }
        continue;
      }

      // Letter clause: (a), (b), (ca), (nb)
      const clauseMatch = line.match(/^(\d+\[)?(\([a-z]{1,2}\))\s+([\s\S]+)$/);
      if (clauseMatch) {
        const inner = clauseMatch[2].slice(1, -1).toLowerCase();
        if (inner.length === 1) lastAlphaCode = inner.charCodeAt(0);
        flush();
        current = {
          kind: "clause",
          marker: (clauseMatch[1] || "") + clauseMatch[2],
          text: clauseMatch[3]
        };
        continue;
      }

      // Proviso / Explanation / Illustration
      const noteMatch = line.match(/^(\d+\[)?(Provided(?:\s+further|\s+also)?\s+that|Explanation(?:\s+[IVX0-9]+)?\.?\s*(?:—|–|-)|Illustrations?\.?\s*(?:—|–|-))\s*([\s\S]*)$/i);
      if (noteMatch) {
        flush();
        current = {
          kind: "callout",
          marker: (noteMatch[1] || "") + noteMatch[2].replace(/\s*(?:—|–|-)$/, ""),
          text: noteMatch[3]
        };
        continue;
      }

      if (current) {
        current.text += "\n" + line;
      } else {
        current = { kind: "paragraph", marker: "", text: line };
      }
    }

    flush();
    return blocks;
  }

  function appendHighlightedText(parentEl, text, query) {
    const str = String(text || "");
    const q = String(query || "").trim();
    if (!q) {
      parentEl.appendChild(document.createTextNode(str));
      return;
    }
    const lower = str.toLowerCase();
    const qLower = q.toLowerCase();
    let idx = 0;
    let hit;
    let hits = 0;
    while ((hit = lower.indexOf(qLower, idx)) !== -1 && hits < 40) {
      if (hit > idx) parentEl.appendChild(document.createTextNode(str.slice(idx, hit)));
      const mark = document.createElement("mark");
      mark.className = "law-highlight";
      mark.textContent = str.slice(hit, hit + q.length);
      parentEl.appendChild(mark);
      idx = hit + q.length;
      hits += 1;
    }
    if (idx < str.length) {
      parentEl.appendChild(document.createTextNode(str.slice(idx)));
    }
  }

  function buildSnippetForQuery(bodyText, query) {
    const compact = String(bodyText || "").replace(/-\s*\n\s*(?=[a-z])/g, "-").replace(/\s+/g, " ").trim();
    if (!compact) return "";
    const q = String(query || "").trim();
    if (!q) return compact.length <= 100 ? compact : compact.slice(0, 100) + "…";
    const pos = compact.toLowerCase().indexOf(q.toLowerCase());
    if (pos === -1) return "";
    const start = Math.max(0, pos - 36);
    const end = Math.min(compact.length, pos + q.length + 74);
    return (start > 0 ? "…" : "") + compact.slice(start, end).trim() + (end < compact.length ? "…" : "");
  }

  function renderStatuteBlocksInto(container, bodyText, rawQuery) {
    const blocks = parseStatuteBlocks(bodyText);
    blocks.forEach(function (blk) {
      if (blk.kind === "page-marker") {
        const div = document.createElement("div");
        div.className = "statute-page-marker";
        div.textContent = blk.text;
        container.appendChild(div);
        return;
      }

      if (blk.kind === "footnote") {
        const div = document.createElement("div");
        div.className = "statute-footnote";
        appendHighlightedText(div, blk.text, rawQuery);
        container.appendChild(div);
        return;
      }

      if (blk.kind === "callout") {
        const box = document.createElement("div");
        box.className = "statute-callout";
        const label = document.createElement("span");
        label.className = "statute-callout-label";
        label.textContent = blk.marker;
        const body = document.createElement("span");
        body.className = "statute-callout-text";
        appendHighlightedText(body, blk.text, rawQuery);
        box.appendChild(label);
        box.appendChild(document.createTextNode(" "));
        box.appendChild(body);
        container.appendChild(box);
        return;
      }

      if (blk.kind === "subsection" || blk.kind === "clause" || blk.kind === "subclause") {
        const row = document.createElement("div");
        row.className = "statute-row is-" + blk.kind;
        const marker = document.createElement("span");
        marker.className = "statute-marker";
        marker.textContent = blk.marker;
        const content = document.createElement("div");
        content.className = "statute-content";
        appendHighlightedText(content, blk.text, rawQuery);
        row.appendChild(marker);
        row.appendChild(content);
        container.appendChild(row);
        return;
      }

      const p = document.createElement("p");
      p.className = "statute-paragraph";
      appendHighlightedText(p, blk.text, rawQuery);
      container.appendChild(p);
    });
  }

  function rankFilteredKeys(sectionsObj, allKeys, queryLower) {
    if (!queryLower) return allKeys.slice();
    const ranked = [];
    allKeys.forEach(function (key) {
      const kLower = key.toLowerCase();
      const raw = String(sectionsObj[key] || "");
      const parsed = splitSectionTitleAndBody(key, raw);
      const tLower = parsed.title.toLowerCase();
      const bLower = raw.toLowerCase();

      if (kLower === queryLower) {
        ranked.push({ key: key, rank: 0 });
      } else if (kLower.startsWith(queryLower)) {
        ranked.push({ key: key, rank: 1 });
      } else if (tLower.includes(queryLower)) {
        ranked.push({ key: key, rank: 2 });
      } else if (bLower.includes(queryLower)) {
        ranked.push({ key: key, rank: 3 });
      }
    });
    ranked.sort(function (a, b) {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return compareSectionKeys(a.key, b.key);
    });
    return ranked.map(function (r) { return r.key; });
  }

  function renderLibrarySplit(topic, actNameToSelect, sectionKeyToOpen) {
    const topicData = lawDataCache[topic.key];
    if (!topicData) return;

    const actNames = Object.keys(topicData);
    const totalSections = countSectionsInTopic(topicData);
    const changingAct = selectedActName !== (actNameToSelect || "");
    selectedTopic = topic;
    selectedActName = actNameToSelect && topicData[actNameToSelect] ? actNameToSelect : "";
    if (changingAct && !sectionKeyToOpen) {
      librarySearchQuery = "";
      visibleSectionsLimit = SECTIONS_PAGE_SIZE;
    }
    selectedSectionKey =
      sectionKeyToOpen && selectedActName && topicData[selectedActName][sectionKeyToOpen] !== undefined
        ? sectionKeyToOpen
        : "";
    allVisibleExpanded = false;
    libraryPage.classList.remove("is-root-view");

    const crumbs = [
      { label: "Law Library", onClick: renderLibraryTopics },
      {
        label: topic.label,
        onClick: selectedActName
          ? function () {
              renderLibrarySplit(topic, "", "");
            }
          : null
      }
    ];
    if (selectedActName) {
      crumbs.push({
        label: selectedActName,
        onClick: selectedSectionKey
          ? function () {
              renderLibrarySplit(topic, selectedActName, "");
            }
          : null
      });
    }
    if (selectedSectionKey) {
      crumbs.push({ label: formatShortRef(selectedActName, selectedSectionKey) });
    }
    renderBreadcrumbs(crumbs);

    clearLibraryContent();

    if (actNames.length === 0) {
      const empty = document.createElement("div");
      empty.className = "library-status";
      empty.textContent = "No acts found in this topic.";
      libraryPageContent.appendChild(empty);
      return;
    }

    const split = document.createElement("div");
    split.className = "library-split" + (selectedActName ? " has-selected-act" : "");

    // Left pane: Acts list
    const actsPane = document.createElement("aside");
    actsPane.className = "library-acts-pane";
    actsPane.setAttribute("aria-label", "Acts in " + topic.label);

    const paneHeading = document.createElement("div");
    paneHeading.className = "library-pane-heading";

    const paneLabel = document.createElement("span");
    paneLabel.className = "library-pane-label";
    paneLabel.textContent = actNames.length + (actNames.length === 1 ? " Act" : " Acts");

    const paneCount = document.createElement("span");
    paneCount.className = "library-pane-count";
    paneCount.textContent = formatSectionCount(totalSections);

    paneHeading.appendChild(paneLabel);
    paneHeading.appendChild(paneCount);
    actsPane.appendChild(paneHeading);

    if (topic.repealed || topic.key === "crime") {
      const compareShortcut = document.createElement("button");
      compareShortcut.type = "button";
      compareShortcut.className = "library-compare-shortcut";
      compareShortcut.appendChild(iconCompare());
      const shortcutLabel = document.createElement("span");
      shortcutLabel.textContent = "Old vs New";
      compareShortcut.appendChild(shortcutLabel);
      compareShortcut.addEventListener("click", openOldVsNewView);
      actsPane.appendChild(compareShortcut);
    }

    actNames.forEach(function (actName) {
      const secCount = countSectionsInObject(topicData[actName]);
      const parts = splitActYear(actName);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "library-act-item" + (actName === selectedActName ? " active" : "");

      const nameEl = document.createElement("span");
      nameEl.className = "library-act-item-name";
      nameEl.textContent = parts.name;

      const metaRow = document.createElement("span");
      metaRow.className = "library-act-meta-row";

      if (parts.year) {
        const yearEl = document.createElement("span");
        yearEl.className = "library-act-year";
        yearEl.textContent = parts.year;
        metaRow.appendChild(yearEl);
      }

      const countBadge = document.createElement("span");
      countBadge.className = "library-card-count";
      countBadge.textContent = formatSectionCount(secCount);
      metaRow.appendChild(countBadge);

      btn.appendChild(nameEl);
      btn.appendChild(metaRow);

      if (topic.repealed) {
        btn.appendChild(createRepealedBadge(true));
      }

      btn.addEventListener("click", function () {
        renderLibrarySplit(topic, actName, "");
      });
      actsPane.appendChild(btn);
    });

    // Right pane: Section Index OR Focused Reader
    const readerPane = document.createElement("div");
    readerPane.className = "library-reader-pane";

    if (selectedActName && selectedSectionKey) {
      renderFocusedSectionReader(readerPane, topic, selectedActName, selectedSectionKey);
    } else if (selectedActName) {
      const header = document.createElement("div");
      header.className = "library-reader-header";

      const mobileBack = document.createElement("button");
      mobileBack.type = "button";
      mobileBack.className = "library-back-btn library-mobile-acts-back";
      mobileBack.appendChild(
        createIcon([{ tag: "path", attrs: { d: "m15 18-6-6 6-6" } }], 15)
      );
      const backTxt = document.createElement("span");
      backTxt.textContent = "All acts";
      mobileBack.appendChild(backTxt);
      mobileBack.addEventListener("click", function () {
        renderLibrarySplit(topic, "", "");
      });
      header.appendChild(mobileBack);

      const titleRow = document.createElement("div");
      titleRow.className = "library-reader-title-row";

      const titleEl = document.createElement("h2");
      titleEl.className = "library-reader-title";
      titleEl.textContent = selectedActName;

      const countPill = document.createElement("span");
      countPill.className = "library-card-count";
      countPill.id = "library-reader-count";

      titleRow.appendChild(titleEl);
      titleRow.appendChild(countPill);
      header.appendChild(titleRow);

      if (topic.repealed) {
        header.appendChild(createRepealedNotice());
      }

      const controls = document.createElement("div");
      controls.className = "library-reader-controls";

      const searchWrap = document.createElement("div");
      searchWrap.className = "library-search-wrap";
      searchWrap.appendChild(
        createIcon([
          { tag: "circle", attrs: { cx: "11", cy: "11", r: "7" } },
          { tag: "path", attrs: { d: "m20 20-3.5-3.5" } }
        ])
      );

      const searchInput = document.createElement("input");
      searchInput.type = "search";
      searchInput.className = "library-search-input";
      searchInput.placeholder = isConstitutionAct(selectedActName)
        ? "Jump to article number or search words…"
        : "Jump to section number or search words…";
      searchInput.setAttribute("aria-label", "Search section number or words");
      searchInput.autocomplete = "off";
      searchInput.value = librarySearchQuery;

      searchWrap.appendChild(searchInput);
      controls.appendChild(searchWrap);
      header.appendChild(controls);

      const listContainer = document.createElement("div");
      listContainer.id = "library-sections-container";

      searchInput.addEventListener("input", function () {
        librarySearchQuery = searchInput.value.trim().toLowerCase();
        visibleSectionsLimit = SECTIONS_PAGE_SIZE;
        populateSectionsContainer(topic, selectedActName, topicData[selectedActName], listContainer, countPill, searchInput.value.trim());
      });

      readerPane.appendChild(header);
      readerPane.appendChild(listContainer);

      populateSectionsContainer(topic, selectedActName, topicData[selectedActName], listContainer, countPill, librarySearchQuery);
    }

    split.appendChild(actsPane);
    split.appendChild(readerPane);
    libraryPageContent.appendChild(split);
    libraryPage.scrollTop = 0;
  }

  function renderFocusedSectionReader(readerPane, topic, actName, secKey) {
    const sectionsObj = lawDataCache[topic.key][actName];
    const allKeys = Object.keys(sectionsObj).sort(compareSectionKeys);
    const currentIdx = allKeys.indexOf(secKey);
    const prevKey = currentIdx > 0 ? allKeys[currentIdx - 1] : null;
    const nextKey = currentIdx !== -1 && currentIdx < allKeys.length - 1 ? allKeys[currentIdx + 1] : null;

    const rawText = String(sectionsObj[secKey] || "");
    const parsed = splitSectionTitleAndBody(secKey, rawText);

    const card = document.createElement("article");
    card.className = "statute-reader-card size-" + readerSize;

    // Top bar: Back to index + Section ref + A-/A+ controls
    const topBar = document.createElement("div");
    topBar.className = "statute-reader-topbar";

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "library-back-btn statute-reader-back";
    backBtn.appendChild(createIcon([{ tag: "path", attrs: { d: "m15 18-6-6 6-6" } }], 15));
    const backSpan = document.createElement("span");
    backSpan.textContent = "Index";
    backBtn.appendChild(backSpan);
    backBtn.addEventListener("click", function () {
      renderLibrarySplit(topic, actName, "");
    });

    const sizeGroup = document.createElement("div");
    sizeGroup.className = "reader-size-group";
    sizeGroup.setAttribute("role", "group");
    sizeGroup.setAttribute("aria-label", "Reading text size");

    const sizeButtons = [];
    [
      { key: "compact", label: "A-", title: "Smaller text" },
      { key: "normal", label: "A", title: "Default text" },
      { key: "comfort", label: "A+", title: "Larger text" }
    ].forEach(function (opt) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "reader-size-btn" + (readerSize === opt.key ? " active" : "");
      btn.textContent = opt.label;
      btn.title = opt.title;
      btn.setAttribute("aria-pressed", String(readerSize === opt.key));
      btn.addEventListener("click", function () {
        readerSize = opt.key;
        try { window.localStorage.setItem(READER_SIZE_KEY, readerSize); } catch (_e) {}
        READER_SIZES.forEach(function (s) { card.classList.remove("size-" + s); });
        card.classList.add("size-" + readerSize);
        sizeButtons.forEach(function (entry) {
          const isActive = entry.key === readerSize;
          entry.btn.classList.toggle("active", isActive);
          entry.btn.setAttribute("aria-pressed", String(isActive));
        });
      });
      sizeButtons.push({ key: opt.key, btn: btn });
      sizeGroup.appendChild(btn);
    });

    topBar.appendChild(backBtn);
    topBar.appendChild(sizeGroup);
    card.appendChild(topBar);

    // Header: Act kicker + Section number + Full crisp title
    const headingWrap = document.createElement("header");
    headingWrap.className = "statute-reader-header";

    const kickerRow = document.createElement("div");
    kickerRow.className = "statute-reader-kicker";

    const secBadge = document.createElement("span");
    secBadge.className = "statute-reader-badge";
    secBadge.textContent = formatSectionLabel(actName, secKey);

    const sep = document.createElement("span");
    sep.className = "statute-reader-sep";
    sep.setAttribute("aria-hidden", "true");
    sep.textContent = "·";

    const actLabel = document.createElement("span");
    actLabel.className = "statute-reader-act";
    actLabel.textContent = actName;

    kickerRow.appendChild(secBadge);
    kickerRow.appendChild(sep);
    kickerRow.appendChild(actLabel);
    if (topic.repealed) {
      kickerRow.appendChild(createRepealedBadge(true));
    }
    headingWrap.appendChild(kickerRow);

    if (topic.repealed) {
      const repealedNoteEl = document.createElement("p");
      repealedNoteEl.className = "statute-repealed-note";
      repealedNoteEl.textContent = REPEALED_NOTE_TEXT;
      headingWrap.appendChild(repealedNoteEl);
    }

    if (parsed.title) {
      const h2 = document.createElement("h2");
      h2.className = "statute-reader-title";
      appendHighlightedText(h2, parsed.title, librarySearchQuery);
      headingWrap.appendChild(h2);
    }

    const mappingSlot = document.createElement("div");
    mappingSlot.className = "statute-mapping-slot";
    mappingSlot.hidden = true;
    headingWrap.appendChild(mappingSlot);

    card.appendChild(headingWrap);
    attachMappingSlot(mappingSlot, actName, secKey, true);

    // Structured readable statute body (68ch max measure, #F4F7FF crisp ink)
    const bodyEl = document.createElement("div");
    bodyEl.className = "statute-reader-body";
    renderStatuteBlocksInto(bodyEl, parsed.body || rawText, librarySearchQuery);
    card.appendChild(bodyEl);

    // Action bar: Ask Specter + Copy citation
    const actionsRow = document.createElement("div");
    actionsRow.className = "statute-reader-actions";

    const askBtn = document.createElement("button");
    askBtn.type = "button";
    askBtn.className = "law-section-action-btn primary";
    askBtn.appendChild(
      createIcon([{ tag: "path", attrs: { d: "M7.9 20A9 9 0 1 0 4 16.1L2 22Z" } }])
    );
    const askLabel = document.createElement("span");
    askLabel.textContent = "Ask Specter about this";
    askBtn.appendChild(askLabel);
    askBtn.addEventListener("click", function () {
      askSpecterAboutSection(actName, secKey);
    });

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "law-section-action-btn";
    const copyIconWrap = document.createElement("span");
    copyIconWrap.style.display = "inline-flex";
    copyIconWrap.appendChild(iconCopy());
    const copyLabel = document.createElement("span");
    copyLabel.textContent = "Copy citation";
    copyBtn.appendChild(copyIconWrap);
    copyBtn.appendChild(copyLabel);
    copyBtn.addEventListener("click", function () {
      const citationText = actName + ", " + formatSectionLabel(actName, secKey) + "\n\n" + rawText;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(citationText)
          .then(function () {
            copyBtn.classList.add("copied");
            while (copyIconWrap.firstChild) copyIconWrap.removeChild(copyIconWrap.firstChild);
            copyIconWrap.appendChild(iconCheck());
            copyLabel.textContent = "Copied";
            window.setTimeout(function () {
              copyBtn.classList.remove("copied");
              while (copyIconWrap.firstChild) copyIconWrap.removeChild(copyIconWrap.firstChild);
              copyIconWrap.appendChild(iconCopy());
              copyLabel.textContent = "Copy citation";
            }, 1700);
          })
          .catch(function () {});
      }
    });

    actionsRow.appendChild(askBtn);
    actionsRow.appendChild(copyBtn);
    card.appendChild(actionsRow);

    // Bottom Prev / Next section navigation
    if (prevKey || nextKey) {
      const nav = document.createElement("nav");
      nav.className = "statute-pager";
      nav.setAttribute("aria-label", "Adjacent sections");

      if (prevKey) {
        const prevParsed = splitSectionTitleAndBody(prevKey, sectionsObj[prevKey]);
        const prevBtn = document.createElement("button");
        prevBtn.type = "button";
        prevBtn.className = "statute-pager-btn is-prev";
        const dir = document.createElement("span");
        dir.className = "statute-pager-dir";
        dir.textContent = "← Previous · " + formatShortRef(actName, prevKey);
        const titleSpan = document.createElement("span");
        titleSpan.className = "statute-pager-title";
        titleSpan.textContent = prevParsed.title || makeSectionPreview(sectionsObj[prevKey]);
        prevBtn.appendChild(dir);
        prevBtn.appendChild(titleSpan);
        prevBtn.addEventListener("click", function () {
          renderLibrarySplit(topic, actName, prevKey);
        });
        nav.appendChild(prevBtn);
      } else {
        nav.appendChild(document.createElement("div"));
      }

      if (nextKey) {
        const nextParsed = splitSectionTitleAndBody(nextKey, sectionsObj[nextKey]);
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "statute-pager-btn is-next";
        const dir = document.createElement("span");
        dir.className = "statute-pager-dir";
        dir.textContent = formatShortRef(actName, nextKey) + " · Next →";
        const titleSpan = document.createElement("span");
        titleSpan.className = "statute-pager-title";
        titleSpan.textContent = nextParsed.title || makeSectionPreview(sectionsObj[nextKey]);
        nextBtn.appendChild(dir);
        nextBtn.appendChild(titleSpan);
        nextBtn.addEventListener("click", function () {
          renderLibrarySplit(topic, actName, nextKey);
        });
        nav.appendChild(nextBtn);
      }

      card.appendChild(nav);
    }

    readerPane.appendChild(card);
  }

  function populateSectionsContainer(topic, actName, sectionsObj, container, countPill, rawQuery) {
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    const allKeys = Object.keys(sectionsObj).sort(compareSectionKeys);
    const totalCount = allKeys.length;
    const query = librarySearchQuery;
    const filteredKeys = rankFilteredKeys(sectionsObj, allKeys, query);

    countPill.textContent = query
      ? filteredKeys.length.toLocaleString() + " of " + formatSectionCount(totalCount)
      : formatSectionCount(totalCount);

    if (filteredKeys.length === 0) {
      const empty = document.createElement("div");
      empty.className = "library-status";
      empty.textContent = "No sections match \"" + (rawQuery || query) + "\".";
      container.appendChild(empty);
      return;
    }

    const indexPanel = document.createElement("div");
    indexPanel.className = "library-index-panel";
    indexPanel.setAttribute("role", "list");

    const slice = filteredKeys.slice(0, visibleSectionsLimit);
    slice.forEach(function (secKey) {
      const rawText = String(sectionsObj[secKey] || "");
      const parsed = splitSectionTitleAndBody(secKey, rawText);
      const displayTitle = parsed.title || makeSectionPreview(rawText);
      const snippet = query ? buildSnippetForQuery(parsed.body || rawText, rawQuery || query) : "";

      const itemWrap = document.createElement("div");
      itemWrap.className = "library-index-item";
      itemWrap.setAttribute("role", "listitem");

      const row = document.createElement("button");
      row.type = "button";
      row.className = "library-index-row";

      const numCol = document.createElement("span");
      numCol.className = "library-index-num";
      numCol.textContent = formatShortRef(actName, secKey);

      const textCol = document.createElement("span");
      textCol.className = "library-index-text";

      const titleEl = document.createElement("span");
      titleEl.className = "library-index-title";
      appendHighlightedText(titleEl, displayTitle, rawQuery || query);
      textCol.appendChild(titleEl);

      if (topic.repealed) {
        textCol.appendChild(createRepealedBadge(true));
      }

      if (snippet) {
        const snipEl = document.createElement("span");
        snipEl.className = "library-index-snippet";
        appendHighlightedText(snipEl, snippet, rawQuery || query);
        textCol.appendChild(snipEl);
      }

      const chevWrap = document.createElement("span");
      chevWrap.className = "library-index-arrow";
      chevWrap.appendChild(
        createIcon([{ tag: "path", attrs: { d: "m9 18 6-6-6-6" } }], 16)
      );

      row.appendChild(numCol);
      row.appendChild(textCol);
      row.appendChild(chevWrap);

      row.addEventListener("click", function () {
        renderLibrarySplit(topic, actName, secKey);
      });

      itemWrap.appendChild(row);

      if (detectMappingForAct(actName)) {
        const mapSlot = document.createElement("div");
        mapSlot.className = "library-index-mapping-slot";
        mapSlot.hidden = true;
        itemWrap.appendChild(mapSlot);
        attachMappingSlot(mapSlot, actName, secKey, true);
      }

      indexPanel.appendChild(itemWrap);
    });

    container.appendChild(indexPanel);

    const remaining = filteredKeys.length - slice.length;
    if (remaining > 0) {
      const moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "library-load-more";
      moreBtn.textContent = "Show more (" + remaining.toLocaleString() + " remaining)";
      moreBtn.addEventListener("click", function () {
        visibleSectionsLimit += SECTIONS_PAGE_SIZE;
        populateSectionsContainer(topic, actName, sectionsObj, container, countPill, rawQuery);
      });
      container.appendChild(moreBtn);
    }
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

    // 2. Initial topics view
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

    if (deleteAllChatsBtn) {
      deleteAllChatsBtn.hidden = chats.length === 0;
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

      if (editingChatId === chat.id) {
        const input = document.createElement("input");
        input.type = "text";
        input.className = "history-rename-input";
        input.value = chat.title || "Conversation";
        input.maxLength = MAX_CHAT_TITLE_LEN;
        input.setAttribute("aria-label", "Rename chat");

        let finished = false;
        function commitRename(save) {
          if (finished) return;
          finished = true;
          editingChatId = null;
          if (save) {
            const nextTitle = input.value.trim().replace(/\s+/g, " ").slice(0, MAX_CHAT_TITLE_LEN);
            if (nextTitle) {
              chat.title = nextTitle;
              saveChats();
            }
          }
          renderHistoryList();
        }

        input.addEventListener("keydown", function (event) {
          if (event.key === "Enter") {
            event.preventDefault();
            commitRename(true);
          } else if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            commitRename(false);
          }
        });
        input.addEventListener("blur", function () {
          commitRename(true);
        });
        input.addEventListener("click", function (event) {
          event.stopPropagation();
        });

        row.appendChild(input);
        historyListEl.appendChild(row);
        window.setTimeout(function () {
          input.focus();
          input.select();
        }, 0);
        return;
      }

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

      const renameBtn = document.createElement("button");
      renameBtn.type = "button";
      renameBtn.className = "history-action-btn";
      renameBtn.setAttribute("aria-label", "Rename chat");
      renameBtn.title = "Rename";
      renameBtn.appendChild(iconPencil());
      renameBtn.addEventListener("click", function (event) {
        event.stopPropagation();
        editingChatId = chat.id;
        renderHistoryList();
      });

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
        if (editingChatId === chat.id) editingChatId = null;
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

      actions.appendChild(renameBtn);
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

    showChatView();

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
        if (Array.isArray(msg.steps) && msg.steps.length > 0) {
          const panel = createThinkingPanel({ live: false, elapsedMs: msg.elapsedMs || 0 });
          msg.steps.forEach(function (step) {
            panel.addStep(step);
          });
          panel.finish(msg.elapsedMs || 0, true);
          ui.contentEl.insertBefore(panel.el, ui.textEl);
        }
        if (Array.isArray(msg.web) && msg.web.length > 0) {
          const webEl = buildWebSection(msg.web);
          if (webEl) ui.contentEl.insertBefore(webEl, ui.textEl);
        }
        const parsed = parseAssistantReply(msg.text || "");
        renderFormattedAnswer(ui.textEl, parsed.cleanText);
        appendAssistantPostContent(ui.contentEl, ui.actionsEl, parsed, msg.sources || []);
      } else if (msg.role === "draft") {
        if (window.specterDraft && window.specterDraft.renderCard) {
          window.specterDraft.renderCard(msg.draft || {});
        }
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
    if (window.specterDraft && window.specterDraft.isActive()) {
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
      if (window.specterDraft && window.specterDraft.isActive()) {
        handleDraftSubmit();
        return;
      }
      if (!isRequestInFlight && !activeTyping && questionInput.value.trim()) {
        submitQuestion(questionInput.value.trim());
      }
    }
  });

  function handleDraftSubmit() {
    if (!window.specterDraft || isRequestInFlight) return;
    const prepared = window.specterDraft.prepareRequest(questionInput.value);
    if (!prepared || prepared.error) return;
    submitQuestion(prepared.prompt, false, prepared.privateDetails);
  }

  chatForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (activeTyping) {
      activeTyping.finishNow();
      return;
    }
    if (window.specterDraft && window.specterDraft.isActive()) {
      handleDraftSubmit();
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

  function iconGlobe() {
    return createIcon([
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "10" } },
      { tag: "path", attrs: { d: "M2 12h20" } },
      { tag: "path", attrs: { d: "M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" } }
    ]);
  }

  function extractHostname(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch (_err) {
      return "";
    }
  }

  function buildWebSection(items) {
    if (!Array.isArray(items) || items.length === 0) return null;

    const validItems = items.filter(function (w) {
      return w && typeof w.url === "string" && w.url.startsWith("https://");
    });
    if (validItems.length === 0) return null;

    const section = document.createElement("section");
    section.className = "web-results-section";
    section.setAttribute("aria-label", "Web search results (unverified)");

    const header = document.createElement("div");
    header.className = "web-results-header";

    const titleWrap = document.createElement("span");
    titleWrap.className = "web-results-title-wrap";
    titleWrap.appendChild(iconGlobe());
    const titleText = document.createElement("span");
    titleText.textContent = "From the web";
    titleWrap.appendChild(titleText);

    const badge = document.createElement("span");
    badge.className = "web-unverified-badge";
    badge.textContent = "Unverified";

    header.appendChild(titleWrap);
    header.appendChild(badge);
    section.appendChild(header);

    const list = document.createElement("div");
    list.className = "web-results-list";

    validItems.forEach(function (w) {
      const card = document.createElement("a");
      card.className = "web-result-card";
      card.href = w.url;
      card.target = "_blank";
      card.rel = "noopener noreferrer";

      const top = document.createElement("div");
      top.className = "web-result-top";

      const title = document.createElement("span");
      title.className = "web-result-title";
      title.textContent = w.title ? String(w.title) : w.url;
      top.appendChild(title);

      const host = extractHostname(w.url);
      if (host) {
        const domain = document.createElement("span");
        domain.className = "web-result-domain";
        domain.textContent = host;
        top.appendChild(domain);
      }

      card.appendChild(top);

      if (w.snippet) {
        const p = document.createElement("p");
        p.className = "web-result-snippet";
        const cleanSnippet = String(w.snippet).replace(/\s+/g, " ").trim();
        p.textContent = cleanSnippet ? cleanSnippet + "…" : "";
        if (cleanSnippet) card.appendChild(p);
      }

      list.appendChild(card);
    });

    section.appendChild(list);
    return section;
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
      chip.title = "Open " + label + " in Law Library";
      chip.addEventListener("click", function () {
        openLawLibrary(label);
      });
      wrap.appendChild(chip);
    });

    return wrap;
  }

  function parseAssistantReply(rawText) {
    let clean = typeof rawText === "string" ? rawText : "";
    let letter = "";
    const options = [];

    // Extract <<LETTER>> ... <<END>> block (hide markers and raw text from chat prose)
    const letterMatch = clean.match(/<<LETTER>>([\s\S]*?)<<END>>/);
    if (letterMatch) {
      letter = letterMatch[1].trim();
      clean = clean.replace(letterMatch[0], "\n").trim();
    }

    // Extract <<OPTIONS: a | b | c>> marker(s) (hide markers from chat prose)
    clean = clean.replace(/<<OPTIONS:\s*([\s\S]*?)>>/g, function (_m, inner) {
      inner.split("|").forEach(function (part) {
        const trimmed = part.trim();
        if (trimmed) options.push(trimmed);
      });
      return "";
    });

    // Clean up extra blank lines left behind after stripping markers
    clean = clean.replace(/\n{3,}/g, "\n\n").trim();

    return {
      cleanText: clean,
      letter: letter,
      options: options
    };
  }

  function printLetterText(letterText, statusEl) {
    const win = window.open("", "_blank");
    if (!win) {
      if (statusEl) {
        statusEl.textContent = "Pop-up blocked — please allow pop-ups to save as PDF, or use Copy text.";
        statusEl.classList.add("is-error");
        statusEl.hidden = false;
      }
      return;
    }

    if (statusEl) statusEl.hidden = true;
    win.document.title = "Letter";

    const style = win.document.createElement("style");
    style.textContent =
      "@page { size: A4; margin: 2cm; }" +
      "body { margin: 0; color: #111; background: #fff; }" +
      "pre { margin: 2cm; white-space: pre-wrap; word-break: break-word;" +
      "font-family: 'Noto Serif Devanagari', 'Nirmala UI', 'Mangal', Georgia, 'Times New Roman', serif;" +
      "font-size: 12pt; line-height: 1.65; }" +
      "@media print { pre { margin: 0; } }";

    const page = win.document.createElement("pre");
    page.textContent = letterText;

    win.document.head.appendChild(style);
    win.document.body.appendChild(page);
    win.focus();

    window.setTimeout(function () {
      try {
        win.print();
      } catch (_err) {
        // User can print manually from the opened tab
      }
    }, 120);
  }

  function buildLetterEditorCard(letterText, privateDetails) {
    const filledLetter = (window.specterDraft && window.specterDraft.applyPlaceholders)
      ? window.specterDraft.applyPlaceholders(letterText, privateDetails)
      : letterText;

    const card = document.createElement("div");
    card.className = "letter-box-card";

    const header = document.createElement("div");
    header.className = "letter-box-header";

    const title = document.createElement("span");
    title.className = "letter-box-title";
    title.appendChild(iconFileText());
    const titleLabel = document.createElement("span");
    titleLabel.textContent = "Editable Letter Draft";
    title.appendChild(titleLabel);

    const privacy = document.createElement("span");
    privacy.className = "draft-local-badge";
    const lockSvg = createIcon([
      { tag: "rect", attrs: { x: "3", y: "11", width: "18", height: "11", rx: "2" } },
      { tag: "path", attrs: { d: "M7 11V7a5 5 0 0 1 10 0v4" } }
    ]);
    privacy.appendChild(lockSvg);
    const privacyLabel = document.createElement("span");
    privacyLabel.textContent = "Name, address & phone stay local";
    privacy.appendChild(privacyLabel);

    header.appendChild(title);
    header.appendChild(privacy);

    // Editable textarea — filled placeholders & edits stay strictly in DOM memory, NEVER sent to server
    const editor = document.createElement("textarea");
    editor.className = "letter-box-editor";
    editor.rows = 12;
    editor.value = filledLetter;
    editor.setAttribute("aria-label", "Editable letter draft");

    const note = document.createElement("div");
    note.className = "letter-box-note";
    note.textContent = "Replace the [placeholders] above and review every fact before saving. Your edits are never sent to the server.";

    const statusEl = document.createElement("div");
    statusEl.className = "draft-status";
    statusEl.setAttribute("role", "status");
    statusEl.hidden = true;

    const actions = document.createElement("div");
    actions.className = "letter-box-actions";

    const pdfBtn = document.createElement("button");
    pdfBtn.type = "button";
    pdfBtn.className = "draft-btn primary";
    pdfBtn.appendChild(
      createIcon([
        { tag: "path", attrs: { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" } },
        { tag: "polyline", attrs: { points: "7 10 12 15 17 10" } },
        { tag: "line", attrs: { x1: "12", y1: "15", x2: "12", y2: "3" } }
      ])
    );
    const pdfLabel = document.createElement("span");
    pdfLabel.textContent = "Save as PDF";
    pdfBtn.appendChild(pdfLabel);
    pdfBtn.addEventListener("click", function () {
      printLetterText(editor.value, statusEl);
    });

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "draft-btn secondary";
    const copyIconWrap = document.createElement("span");
    copyIconWrap.style.display = "inline-flex";
    copyIconWrap.appendChild(iconCopy());
    const copyLabel = document.createElement("span");
    copyLabel.textContent = "Copy text";
    copyBtn.appendChild(copyIconWrap);
    copyBtn.appendChild(copyLabel);
    copyBtn.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(editor.value)
          .then(function () {
            while (copyIconWrap.firstChild) copyIconWrap.removeChild(copyIconWrap.firstChild);
            copyIconWrap.appendChild(iconCheck());
            copyLabel.textContent = "Copied";
            window.setTimeout(function () {
              while (copyIconWrap.firstChild) copyIconWrap.removeChild(copyIconWrap.firstChild);
              copyIconWrap.appendChild(iconCopy());
              copyLabel.textContent = "Copy text";
            }, 1800);
          })
          .catch(function () {
            statusEl.textContent = "Could not copy automatically. Use Save as PDF.";
            statusEl.classList.add("is-error");
            statusEl.hidden = false;
          });
      }
    });

    actions.appendChild(pdfBtn);
    actions.appendChild(copyBtn);

    card.appendChild(header);
    card.appendChild(editor);
    card.appendChild(note);
    card.appendChild(statusEl);
    card.appendChild(actions);
    return card;
  }

  function buildOptionsRow(options) {
    if (!Array.isArray(options) || options.length === 0) return null;

    const section = document.createElement("section");
    section.className = "options-section";
    section.setAttribute("aria-label", "Follow-up questions");

    const header = document.createElement("div");
    header.className = "options-section-header";
    header.appendChild(
      createIcon([
        { tag: "polyline", attrs: { points: "15 10 20 15 15 20" } },
        { tag: "path", attrs: { d: "M4 4v7a4 4 0 0 0 4 4h12" } }
      ])
    );
    const headerLabel = document.createElement("span");
    headerLabel.textContent = "Follow-up";
    header.appendChild(headerLabel);

    const row = document.createElement("div");
    row.className = "options-chips-row";

    options.forEach(function (optText) {
      const isDraft = /^(draft|write)\b/i.test(optText.trim());
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-chip-btn" + (isDraft ? " is-action-draft" : "");

      const left = document.createElement("span");
      left.className = "option-chip-left";

      const iconWrap = document.createElement("span");
      iconWrap.className = "option-chip-icon";
      iconWrap.appendChild(
        isDraft
          ? iconFileText()
          : createIcon([
              { tag: "polyline", attrs: { points: "15 10 20 15 15 20" } },
              { tag: "path", attrs: { d: "M4 4v7a4 4 0 0 0 4 4h12" } }
            ])
      );

      const textEl = document.createElement("span");
      textEl.className = "option-chip-text";
      textEl.textContent = optText;

      left.appendChild(iconWrap);
      left.appendChild(textEl);

      const arrow = document.createElement("span");
      arrow.className = "option-chip-arrow";
      arrow.appendChild(
        createIcon([
          { tag: "path", attrs: { d: "M5 12h14" } },
          { tag: "path", attrs: { d: "m12 5 7 7-7 7" } }
        ])
      );

      btn.appendChild(left);
      btn.appendChild(arrow);
      btn.addEventListener("click", function () {
        if (!isRequestInFlight) {
          submitQuestion(optText);
        }
      });
      row.appendChild(btn);
    });

    section.appendChild(header);
    section.appendChild(row);
    return section;
  }

  function appendAssistantPostContent(contentEl, actionsEl, parsed, sources, privateDetails) {
    const safeParsed = typeof parsed === "string"
      ? parseAssistantReply(parsed)
      : (parsed || { cleanText: "", letter: "", options: [] });

    if (safeParsed.letter) {
      contentEl.insertBefore(buildLetterEditorCard(safeParsed.letter, privateDetails), actionsEl);
    }

    const optionsEl = buildOptionsRow(safeParsed.options);
    if (optionsEl) {
      contentEl.insertBefore(optionsEl, actionsEl);
    }

    const topicChipsEl = buildTopicChips(sources);
    if (topicChipsEl) {
      contentEl.insertBefore(topicChipsEl, actionsEl);
    }

    actionsEl.appendChild(createCopyButton(safeParsed.cleanText || safeParsed.letter || ""));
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
  // Answer Heading Normalization & Semantic Renderer (textContent only)
  // ============================================================

  const SECTION_HEADING_MAP = {
    "in short": "In short",
    "laws that apply": "Laws that apply",
    "it may also be": "It may also be",
    "what you can do": "What you can do",
    "do this now": "Do this now",
    "next steps": "Next steps",
    "who to contact": "Who to contact",
    "punishment": "Punishment"
  };

  function matchSectionHeading(line) {
    const trimmed = String(line || "").trim();
    if (!trimmed) return null;
    const withoutColon = trimmed.replace(/:$/, "").trim();
    const key = withoutColon.toLowerCase();
    return Object.prototype.hasOwnProperty.call(SECTION_HEADING_MAP, key)
      ? SECTION_HEADING_MAP[key]
      : null;
  }

  function normalizeAnswerHeadings(rawText) {
    if (typeof rawText !== "string" || !rawText) return "";
    return rawText
      .split(/\r?\n/)
      .map(function (line) {
        const heading = matchSectionHeading(line);
        return heading || line;
      })
      .join("\n");
  }

  function renderFormattedAnswer(textEl, rawText) {
    const safeText = typeof rawText === "string" ? rawText : "";
    while (textEl.firstChild) {
      textEl.removeChild(textEl.firstChild);
    }

    if (!safeText.trim()) {
      textEl.classList.remove("is-structured");
      return;
    }

    const lines = safeText.split(/\r?\n/);
    let currentList = null;
    let paragraphLines = [];

    function flushParagraph() {
      if (paragraphLines.length === 0) return;
      const joined = paragraphLines.join("\n");
      paragraphLines = [];
      const p = document.createElement("p");
      const isDisclaimer = /^this is general information,\s*not legal advice\.?$/i.test(joined.trim());
      p.className = isDisclaimer ? "answer-note" : "answer-paragraph";
      p.textContent = joined;
      textEl.appendChild(p);
    }

    function closeList() {
      currentList = null;
    }

    lines.forEach(function (line) {
      const trimmed = line.trim();
      if (!trimmed) {
        flushParagraph();
        closeList();
        return;
      }

      const heading = matchSectionHeading(trimmed);
      if (heading) {
        flushParagraph();
        closeList();
        const h = document.createElement("div");
        h.className = "answer-section-heading";
        h.textContent = heading;
        textEl.appendChild(h);
        return;
      }

      const bulletMatch = trimmed.match(/^(?:[-•*])\s+(.+)$/);
      if (bulletMatch) {
        flushParagraph();
        if (!currentList) {
          currentList = document.createElement("ul");
          currentList.className = "answer-list";
          textEl.appendChild(currentList);
        }
        const li = document.createElement("li");
        li.textContent = bulletMatch[1];
        currentList.appendChild(li);
        return;
      }

      closeList();
      paragraphLines.push(trimmed);
    });

    flushParagraph();
    textEl.classList.add("is-structured");
  }

  // ============================================================
  // Smooth Adaptive Typing Effect
  // ============================================================

  function typeText(textEl, fullText, onComplete) {
    const safeText = normalizeAnswerHeadings(typeof fullText === "string" ? fullText : "");
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || safeText.length === 0) {
      renderFormattedAnswer(textEl, safeText);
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

    textEl.classList.remove("is-structured");
    textEl.textContent = "";
    textEl.appendChild(textNode);
    textEl.appendChild(caret);

    function finalize(invokeCallback) {
      if (stopped) return;
      stopped = true;
      if (timerId !== null) window.clearTimeout(timerId);
      caret.remove();
      renderFormattedAnswer(textEl, safeText);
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
  // Live Agent Thinking Panel (100% textContent, zero innerHTML)
  // ============================================================

  function iconSparkle() {
    return createIcon([
      { tag: "path", attrs: { d: "M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3Z" } }
    ]);
  }

  function iconSearchSmall() {
    return createIcon([
      { tag: "circle", attrs: { cx: "11", cy: "11", r: "7" } },
      { tag: "path", attrs: { d: "m20 20-3.5-3.5" } }
    ]);
  }

  function iconFileText() {
    return createIcon([
      { tag: "path", attrs: { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" } },
      { tag: "path", attrs: { d: "M14 2v6h6" } },
      { tag: "line", attrs: { x1: "8", y1: "13", x2: "16", y2: "13" } },
      { tag: "line", attrs: { x1: "8", y1: "17", x2: "13", y2: "17" } }
    ]);
  }

  function setWebSearch(enabled) {
    useWeb = Boolean(enabled);
    if (webModeChip) {
      webModeChip.setAttribute("aria-checked", String(useWeb));
      webModeChip.classList.toggle("is-active", useWeb);
    }
  }

  if (webModeChip) {
    webModeChip.addEventListener("click", function () {
      setWebSearch(!useWeb);
    });
  }

  function formatActionSummary(tool, args) {
    const safeArgs = args && typeof args === "object" ? args : {};
    if (tool === "search_law") {
      return {
        label: "Searching Indian law",
        liveText: "Searching Indian law…",
        detail: safeArgs.query ? String(safeArgs.query) : ""
      };
    }
    if (tool === "get_section") {
      const act = safeArgs.act ? String(safeArgs.act) : "";
      const sec = safeArgs.section ? String(safeArgs.section) : "";
      const detail = act && sec ? act + " · Section " + sec : act || (sec ? "Section " + sec : "");
      return {
        label: "Reading section",
        liveText: "Reading section…",
        detail: detail
      };
    }
    if (tool === "web_search_cases") {
      return {
        label: "Searching web judgments",
        liveText: "Searching web judgments…",
        detail: safeArgs.query ? String(safeArgs.query) : ""
      };
    }
    if (tool === "search_cases") {
      return {
        label: "Searching case database",
        liveText: "Searching case database…",
        detail: safeArgs.query ? String(safeArgs.query) : ""
      };
    }
    if (tool === "get_helpline") {
      return {
        label: "Checking helpline",
        liveText: "Checking helpline…",
        detail: safeArgs.category ? String(safeArgs.category) : ""
      };
    }
    if (tool === "check_deadline") {
      const kind = safeArgs.kind ? String(safeArgs.kind).replace(/_/g, " ") : "";
      const dt = safeArgs.start_date ? String(safeArgs.start_date) : "";
      return {
        label: "Checking deadline",
        liveText: "Checking legal deadline…",
        detail: kind && dt ? kind + " · " + dt : kind || dt
      };
    }
    if (tool === "find_police_station") {
      const area = safeArgs.area ? String(safeArgs.area) : "";
      const st = safeArgs.likely_station ? String(safeArgs.likely_station) : "";
      return {
        label: "Finding police station",
        liveText: "Looking up police station…",
        detail: st || area
      };
    }
    if (tool === "draft_complaint") {
      return {
        label: "Drafting complaint",
        liveText: "Drafting complaint…",
        detail: safeArgs.kind ? String(safeArgs.kind) : ""
      };
    }
    return {
      label: tool || "Action",
      liveText: tool ? "Running " + tool + "…" : "Working…",
      detail: Object.keys(safeArgs).length ? JSON.stringify(safeArgs) : ""
    };
  }

  function formatDuration(ms) {
    if (!ms || ms <= 0) return "";
    if (ms < 1000) return (ms / 1000).toFixed(1) + "s";
    const secs = ms / 1000;
    return secs < 10 ? secs.toFixed(1) + "s" : Math.round(secs) + "s";
  }

  function createThinkingPanel(options) {
    const opts = options || {};
    const isLive = Boolean(opts.live);
    const startTime = Date.now();
    let timerId = null;
    let userToggled = false;
    let waitingEl = null;
    let searchCount = 0;
    let sectionReadCount = 0;
    let thoughtCount = 0;

    const panel = document.createElement("div");
    panel.className = "thinking-panel" + (isLive ? " is-active open" : " is-done");

    const panelId = "thinking-panel-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "thinking-trigger";
    trigger.setAttribute("aria-expanded", String(isLive));
    trigger.setAttribute("aria-controls", panelId);

    const left = document.createElement("span");
    left.className = "thinking-trigger-left";

    const dot = document.createElement("span");
    dot.className = "thinking-status-dot";
    dot.setAttribute("aria-hidden", "true");

    const summaryEl = document.createElement("span");
    summaryEl.className = "thinking-summary";
    summaryEl.textContent = isLive ? "Analyzing your situation…" : "Reasoning steps";

    left.appendChild(dot);
    left.appendChild(summaryEl);

    const right = document.createElement("span");
    right.className = "thinking-trigger-right";

    const timerEl = document.createElement("span");
    timerEl.className = "thinking-timer";
    timerEl.textContent = isLive ? "0.0s" : formatDuration(opts.elapsedMs || 0);

    right.appendChild(timerEl);
    right.appendChild(iconChevronDown());

    trigger.appendChild(left);
    trigger.appendChild(right);

    const bodyWrap = document.createElement("div");
    bodyWrap.className = "thinking-body-wrap";
    bodyWrap.id = panelId;

    const bodyInner = document.createElement("div");
    bodyInner.className = "thinking-body-inner";

    const timeline = document.createElement("div");
    timeline.className = "thinking-timeline";

    if (isLive) {
      waitingEl = document.createElement("div");
      waitingEl.className = "thinking-waiting";
      waitingEl.textContent = "Identifying facts and relevant provisions…";
      timeline.appendChild(waitingEl);

      timerId = window.setInterval(function () {
        timerEl.textContent = formatDuration(Date.now() - startTime);
      }, 120);
    }

    bodyInner.appendChild(timeline);
    bodyWrap.appendChild(bodyInner);
    panel.appendChild(trigger);
    panel.appendChild(bodyWrap);

    trigger.addEventListener("click", function () {
      userToggled = true;
      const isOpen = panel.classList.toggle("open");
      trigger.setAttribute("aria-expanded", String(isOpen));
    });

    function addStep(event) {
      if (!event || !event.type) return;
      if (waitingEl) {
        waitingEl.remove();
        waitingEl = null;
      }

      const row = document.createElement("div");
      row.className = "thinking-step is-" + event.type;

      const iconBox = document.createElement("span");
      iconBox.className = "thinking-step-icon";

      const body = document.createElement("div");
      body.className = "thinking-step-body";

      const labelEl = document.createElement("span");
      labelEl.className = "thinking-step-label";

      if (event.type === "thought") {
        thoughtCount += 1;
        iconBox.appendChild(iconSparkle());
        labelEl.textContent = "Thought";
        const textEl = document.createElement("div");
        textEl.className = "thinking-step-text";
        textEl.textContent = String(event.text || "");
        body.appendChild(labelEl);
        body.appendChild(textEl);
        if (isLive && panel.classList.contains("is-active")) {
          summaryEl.textContent = "Thinking through legal issues…";
        }
      } else if (event.type === "action") {
        const info = formatActionSummary(event.tool, event.args);
        if (event.tool === "search_law") searchCount += 1;
        else if (event.tool === "get_section") sectionReadCount += 1;
        iconBox.appendChild(event.tool === "get_section" ? iconFileText() : iconSearchSmall());
        labelEl.textContent = info.label;
        body.appendChild(labelEl);
        if (info.detail) {
          const pill = document.createElement("span");
          pill.className = "thinking-step-pill";
          pill.textContent = info.detail;
          body.appendChild(pill);
        }
        if (isLive && panel.classList.contains("is-active")) {
          summaryEl.textContent = info.liveText;
        }
      } else if (event.type === "observation") {
        iconBox.appendChild(iconFileText());
        labelEl.textContent = event.tool ? "Result · " + event.tool : "Result";
        const textEl = document.createElement("div");
        textEl.className = "thinking-step-text";
        textEl.textContent = String(event.preview || "").replace(/\s+/g, " ").trim();
        body.appendChild(labelEl);
        body.appendChild(textEl);
        if (isLive && panel.classList.contains("is-active")) {
          summaryEl.textContent = "Checking section ingredients…";
        }
      } else {
        return;
      }

      row.appendChild(iconBox);
      row.appendChild(body);
      timeline.appendChild(row);
      if (isLive) {
        timeline.scrollTop = timeline.scrollHeight;
      }
    }

    function finish(explicitElapsedMs, skipAutoCollapse) {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
      if (waitingEl) {
        waitingEl.remove();
        waitingEl = null;
      }

      const finalMs = typeof explicitElapsedMs === "number" && explicitElapsedMs > 0
        ? explicitElapsedMs
        : Date.now() - startTime;

      panel.classList.remove("is-active");
      panel.classList.add("is-done");
      timerEl.textContent = formatDuration(finalMs);

      const parts = [];
      if (searchCount > 0) parts.push(searchCount + (searchCount === 1 ? " search" : " searches"));
      if (sectionReadCount > 0) parts.push(sectionReadCount + (sectionReadCount === 1 ? " section read" : " sections read"));
      if (parts.length === 0 && thoughtCount > 0) {
        parts.push(thoughtCount + (thoughtCount === 1 ? " step" : " steps"));
      }

      const durText = formatDuration(finalMs);
      const baseTitle = durText ? "Thought for " + durText : "Reasoning steps";
      summaryEl.textContent = parts.length > 0 ? baseTitle + " · " + parts.join(" · ") : baseTitle;
      timerEl.textContent = "";

      if (!skipAutoCollapse && !userToggled) {
        window.setTimeout(function () {
          if (!userToggled) {
            panel.classList.remove("open");
            trigger.setAttribute("aria-expanded", "false");
          }
        }, 260);
      }

      return finalMs;
    }

    function destroy() {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    }

    return { el: panel, addStep: addStep, finish: finish, destroy: destroy };
  }

  // ============================================================
  // Submit Flow — Live SSE /ask/stream with /ask fallback
  // ============================================================

  async function readErrorMessage(response) {
    if (response.status === 422) {
      return "Please enter at least 2 characters.";
    }
    try {
      const errBody = await response.json();
      if (errBody && typeof errBody.detail === "string") {
        return errBody.detail;
      }
    } catch (_err) {
      // Fall through to generic message
    }
    return "Something went wrong while fetching your answer. Please check your connection and try again.";
  }

  function buildHistoryPayload(chat) {
    if (!chat || !Array.isArray(chat.messages)) return [];
    const turns = [];
    chat.messages.forEach(function (msg) {
      if ((msg.role === "user" || msg.role === "assistant") && typeof msg.text === "string" && msg.text.trim()) {
        turns.push({
          role: msg.role,
          content: msg.text.trim().slice(0, 12000)
        });
      }
    });
    return turns.slice(-6);
  }

  async function submitQuestion(rawQuestion, isRetry, privateDetails) {
    const question = (rawQuestion || "").trim();
    if (!question || isRequestInFlight) return;

    if (question.length > 1000) {
      stage.classList.remove("is-empty");
      appendErrorMessage(
        "Your message is too long (" + question.length + "/1000 characters). Please shorten it and try again.",
        ""
      );
      scrollToBottom(false);
      return;
    }

    if (activeTyping) {
      activeTyping.finishNow();
    }

    closeAllPopovers();
    stage.classList.remove("is-empty");

    let chat = getActiveChat();
    if (!chat) {
      chat = createChatRecord(question);
    }

    // Build history from turns BEFORE the current question
    const historyPayload = isRetry
      ? buildHistoryPayload(chat).slice(0, -1)
      : buildHistoryPayload(chat);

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
    const thinkingPanel = createThinkingPanel({ live: true });
    assistantUI.contentEl.insertBefore(thinkingPanel.el, assistantUI.textEl);
    scrollToBottom(false);

    const requestStart = Date.now();
    const collectedSteps = [];
    let finalPayload = null;

    isRequestInFlight = true;
    updateSendButtonState();

    try {
      const requestBody = JSON.stringify({
        question: question,
        web: useWeb,
        history: historyPayload
      });

      const streamRes = await fetch("/ask/stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: requestBody
      });

      if (streamRes.status === 404 || streamRes.status === 405) {
        // Graceful fallback for servers that only expose POST /ask
        const fallbackRes = await fetch("/ask", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: requestBody
        });
        if (!fallbackRes.ok) {
          throw new Error(await readErrorMessage(fallbackRes));
        }
        const data = await fallbackRes.json();
        const fallbackSteps = data && Array.isArray(data.steps) ? data.steps : [];
        fallbackSteps.forEach(function (step) {
          collectedSteps.push(step);
          thinkingPanel.addStep(step);
        });
        finalPayload = {
          answer: data && typeof data.answer === "string"
            ? data.answer
            : "No answer was returned by the server.",
          sources: data && Array.isArray(data.sources) ? data.sources : [],
          steps: collectedSteps,
          web: data && Array.isArray(data.web) ? data.web : []
        };
      } else if (!streamRes.ok) {
        throw new Error(await readErrorMessage(streamRes));
      } else if (streamRes.body && streamRes.body.getReader) {
        const reader = streamRes.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          buffer += decoder.decode(chunk.value, { stream: true });

          const blocks = buffer.split("\n\n");
          buffer = blocks.pop() || "";

          for (let i = 0; i < blocks.length; i += 1) {
            const line = blocks[i].trim();
            if (!line.startsWith("data:")) continue;
            const jsonText = line.slice(5).trim();
            if (!jsonText) continue;

            let event;
            try {
              event = JSON.parse(jsonText);
            } catch (_parseErr) {
              continue;
            }

            if (event.type === "thought" || event.type === "action" || event.type === "observation") {
              collectedSteps.push(event);
              thinkingPanel.addStep(event);
              if (isNearBottom()) scrollToBottom(true);
            } else if (event.type === "final") {
              finalPayload = event;
            } else if (event.type === "error") {
              throw new Error(event.message || "Specter is busy. Please try again in a minute.");
            }
          }
        }
      }

      if (!finalPayload) {
        throw new Error("Connection closed before an answer was received. Please try again.");
      }

      const answer = typeof finalPayload.answer === "string"
        ? finalPayload.answer
        : "No answer was returned by the server.";
      const parsedReply = parseAssistantReply(answer);
      const sources = Array.isArray(finalPayload.sources) ? finalPayload.sources : [];
      const webItems = Array.isArray(finalPayload.web) ? finalPayload.web : [];
      const stepsToSave = Array.isArray(finalPayload.steps) && finalPayload.steps.length > 0
        ? finalPayload.steps
        : collectedSteps;
      const elapsedMs = Date.now() - requestStart;

      if (stepsToSave.length > 0) {
        thinkingPanel.finish(elapsedMs, false);
      } else {
        thinkingPanel.destroy();
        thinkingPanel.el.remove();
      }

      // Show web results directly at the top BEFORE the answer
      if (webItems.length > 0) {
        const webEl = buildWebSection(webItems);
        if (webEl) assistantUI.contentEl.insertBefore(webEl, assistantUI.textEl);
      }

      // Persist original unedited server answer + thinking trace + web hits
      // (User edits in the letter box stay strictly on-device and are never sent back)
      const assistantRecord = { role: "assistant", text: answer, sources: sources };
      if (stepsToSave.length > 0) {
        assistantRecord.steps = stepsToSave;
        assistantRecord.elapsedMs = elapsedMs;
      }
      if (webItems.length > 0) {
        assistantRecord.web = webItems;
      }
      chat.messages.push(assistantRecord);
      chat.updatedAt = Date.now();
      saveChats();

      isRequestInFlight = false;
      setSendButtonTyping(true);

      const currentChatIdAtStart = chat.id;
      activeTyping = typeText(assistantUI.textEl, parsedReply.cleanText, function () {
        activeTyping = null;
        setSendButtonTyping(false);

        if (activeChatId !== currentChatIdAtStart) return;

        appendAssistantPostContent(assistantUI.contentEl, assistantUI.actionsEl, parsedReply, sources, privateDetails);
        if (isNearBottom()) scrollToBottom(false);
      });
    } catch (error) {
      thinkingPanel.destroy();
      assistantUI.row.remove();
      isRequestInFlight = false;
      setSendButtonTyping(false);

      const errorMessage =
        error && error.message && error.message.length < 180
          ? error.message
          : "Something went wrong while fetching your answer. Please check your connection and try again.";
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
