/* ============================================================
   Specter — Gemini-style Inline Draft Mode (Privacy-First)
   - Name, address & phone stay strictly in browser memory
   - Never included in /ask/stream requests, history, or localStorage
   - Replaces [YOUR NAME], [YOUR ADDRESS], [YOUR PHONE] only locally
   - Strictly uses createElement / textContent (never innerHTML)
   ============================================================ */

(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const MAX_QUESTION_LEN = 1000;

  function makeIcon(paths) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.85");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    paths.forEach(function (spec) {
      const el = document.createElementNS(SVG_NS, spec.tag);
      Object.keys(spec.attrs).forEach(function (k) {
        el.setAttribute(k, spec.attrs[k]);
      });
      svg.appendChild(el);
    });
    return svg;
  }

  function iconDoc() {
    return makeIcon([
      { tag: "path", attrs: { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" } },
      { tag: "path", attrs: { d: "M14 2v6h6" } },
      { tag: "line", attrs: { x1: "8", y1: "13", x2: "16", y2: "13" } },
      { tag: "line", attrs: { x1: "8", y1: "17", x2: "13", y2: "17" } }
    ]);
  }

  function iconLock() {
    return makeIcon([
      { tag: "rect", attrs: { x: "3", y: "11", width: "18", height: "11", rx: "2" } },
      { tag: "path", attrs: { d: "M7 11V7a5 5 0 0 1 10 0v4" } }
    ]);
  }

  function createLabeledField(labelText, inputEl, extraClass) {
    const wrap = document.createElement("label");
    wrap.className = "draft-inline-field" + (extraClass ? " " + extraClass : "");
    const label = document.createElement("span");
    label.className = "draft-inline-label";
    label.textContent = labelText;
    wrap.appendChild(label);
    wrap.appendChild(inputEl);
    return wrap;
  }

  // DOM References
  const stageEl = document.getElementById("stage");
  const composerShell = document.querySelector(".composer-shell");
  const composerPill = document.getElementById("chat-form");
  const questionInput = document.getElementById("question-input");
  const sendBtn = document.getElementById("send-btn");
  const quickMenu = document.getElementById("quick-menu");
  const plusBtn = document.getElementById("plus-btn");
  const draftBtn = document.getElementById("draftBtn");
  const sourcesToggle = document.getElementById("expand-sources-toggle");
  const composerDraftPill = document.getElementById("composer-draft-pill");

  if (!composerShell || !composerPill || !questionInput || !sendBtn) return;

  const DEFAULT_PLACEHOLDER = questionInput.getAttribute("placeholder") || "Describe your situation...";
  const POLICE_PLACEHOLDER = "Describe what happened…";
  const CONSUMER_PLACEHOLDER = "Item/service, issue, and relief wanted…";

  let isDraftMode = false;
  let draftKind = "police"; // "police" | "consumer"
  let isPrivateOpen = window.innerWidth > 600;

  // ============================================================
  // 1. Inline Active Mode Chip inside the Composer Pill
  // ============================================================

  const modeChip = document.createElement("span");
  modeChip.className = "draft-mode-chip";
  modeChip.hidden = true;
  modeChip.appendChild(iconDoc());

  const modeChipText = document.createElement("span");
  modeChipText.textContent = "Draft";
  modeChip.appendChild(modeChipText);

  const modeChipClose = document.createElement("button");
  modeChipClose.type = "button";
  modeChipClose.className = "draft-mode-chip-close";
  modeChipClose.setAttribute("aria-label", "Exit draft mode");
  modeChipClose.title = "Exit draft mode";
  modeChipClose.appendChild(
    makeIcon([
      { tag: "path", attrs: { d: "M18 6L6 18" } },
      { tag: "path", attrs: { d: "M6 6l12 12" } }
    ])
  );
  modeChipClose.addEventListener("click", function () {
    setDraftMode(false);
    questionInput.focus();
  });
  modeChip.appendChild(modeChipClose);

  composerPill.insertBefore(modeChip, questionInput);

  // ============================================================
  // 2. Compact Inline Draft Details Bar above the Composer Pill
  // ============================================================

  const draftPanel = document.createElement("div");
  draftPanel.className = "draft-inline-panel";
  draftPanel.id = "draft-inline-panel";
  draftPanel.setAttribute("role", "region");
  draftPanel.setAttribute("aria-label", "Complaint details");
  draftPanel.hidden = true;

  const panelTop = document.createElement("div");
  panelTop.className = "draft-panel-top";

  const kindSwitch = document.createElement("div");
  kindSwitch.className = "draft-kind-switch";
  kindSwitch.setAttribute("role", "radiogroup");
  kindSwitch.setAttribute("aria-label", "Complaint type");

  const policeTab = document.createElement("button");
  policeTab.type = "button";
  policeTab.className = "draft-kind-btn active";
  policeTab.setAttribute("role", "radio");
  policeTab.setAttribute("aria-checked", "true");
  policeTab.textContent = "Police";

  const consumerTab = document.createElement("button");
  consumerTab.type = "button";
  consumerTab.className = "draft-kind-btn";
  consumerTab.setAttribute("role", "radio");
  consumerTab.setAttribute("aria-checked", "false");
  consumerTab.textContent = "Consumer";

  kindSwitch.appendChild(policeTab);
  kindSwitch.appendChild(consumerTab);

  const panelCloseBtn = document.createElement("button");
  panelCloseBtn.type = "button";
  panelCloseBtn.className = "draft-panel-close";
  panelCloseBtn.setAttribute("aria-label", "Close draft mode");
  panelCloseBtn.title = "Close draft mode";
  panelCloseBtn.appendChild(
    makeIcon([
      { tag: "path", attrs: { d: "M18 6L6 18" } },
      { tag: "path", attrs: { d: "M6 6l12 12" } }
    ])
  );
  panelCloseBtn.addEventListener("click", function () {
    setDraftMode(false);
    questionInput.focus();
  });

  panelTop.appendChild(kindSwitch);
  panelTop.appendChild(panelCloseBtn);

  // Scrollable inner body so fields stay reachable even with mobile keyboard open
  const panelBody = document.createElement("div");
  panelBody.className = "draft-panel-body";

  // Group 1: Incident details (sent to generate the draft)
  const caseSection = document.createElement("div");
  caseSection.className = "draft-section-grid";

  const placeInput = document.createElement("input");
  placeInput.type = "text";
  placeInput.className = "draft-inline-input";
  placeInput.placeholder = "Area or city";

  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateInput.className = "draft-inline-input draft-date-input";

  const dateFieldWrap = document.createElement("label");
  dateFieldWrap.className = "draft-inline-field";
  const dateLabelRow = document.createElement("span");
  dateLabelRow.className = "draft-label-row";
  const dateLabel = document.createElement("span");
  dateLabel.className = "draft-inline-label";
  dateLabel.textContent = "Incident date";
  const todayBtn = document.createElement("button");
  todayBtn.type = "button";
  todayBtn.className = "draft-today-btn";
  todayBtn.textContent = "Today";
  todayBtn.title = "Fill today's date";
  todayBtn.addEventListener("click", function (event) {
    event.preventDefault();
    event.stopPropagation();
    const now = new Date();
    const yyyy = String(now.getFullYear());
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    dateInput.value = yyyy + "-" + mm + "-" + dd;
    if (isDraftMode) updateCharMeter();
  });
  dateLabelRow.appendChild(dateLabel);
  dateLabelRow.appendChild(todayBtn);
  dateFieldWrap.appendChild(dateLabelRow);
  dateFieldWrap.appendChild(dateInput);

  caseSection.appendChild(createLabeledField("Incident place", placeInput));
  caseSection.appendChild(dateFieldWrap);

  // Group 2: Private details (collapsible on mobile, strictly filled locally on device)
  const privateCard = document.createElement("div");
  privateCard.className = "draft-private-card" + (isPrivateOpen ? " is-open" : "");

  const privateToggle = document.createElement("button");
  privateToggle.type = "button";
  privateToggle.className = "draft-private-toggle";
  privateToggle.setAttribute("aria-expanded", String(isPrivateOpen));

  const privateLeft = document.createElement("span");
  privateLeft.className = "draft-private-left";
  privateLeft.appendChild(iconLock());
  const privateTitle = document.createElement("span");
  privateTitle.className = "draft-private-title";
  privateTitle.textContent = "Your details · On device only";
  privateLeft.appendChild(privateTitle);

  const privateRight = document.createElement("span");
  privateRight.className = "draft-private-right";
  const privateStatus = document.createElement("span");
  privateStatus.className = "draft-private-status";
  privateStatus.textContent = "Optional";
  const privateChevron = makeIcon([{ tag: "path", attrs: { d: "m6 9 6 6 6-6" } }]);
  privateChevron.classList.add("draft-private-chevron");
  privateRight.appendChild(privateStatus);
  privateRight.appendChild(privateChevron);

  privateToggle.appendChild(privateLeft);
  privateToggle.appendChild(privateRight);

  const privateBody = document.createElement("div");
  privateBody.className = "draft-private-body";
  privateBody.hidden = !isPrivateOpen;

  const privateGrid = document.createElement("div");
  privateGrid.className = "draft-inline-grid";

  // Private fields — filled into the letter locally ONLY, never sent to the server
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.className = "draft-inline-input";
  nameInput.placeholder = "Your full name";
  nameInput.autocomplete = "name";

  const phoneInput = document.createElement("input");
  phoneInput.type = "tel";
  phoneInput.className = "draft-inline-input";
  phoneInput.placeholder = "Phone number";
  phoneInput.autocomplete = "tel";

  const addressInput = document.createElement("input");
  addressInput.type = "text";
  addressInput.className = "draft-inline-input";
  addressInput.placeholder = "House no., street, city";
  addressInput.autocomplete = "street-address";

  privateGrid.appendChild(createLabeledField("Your name", nameInput));
  privateGrid.appendChild(createLabeledField("Your phone", phoneInput));
  privateGrid.appendChild(createLabeledField("Your address", addressInput, "draft-span-2"));
  privateBody.appendChild(privateGrid);

  privateCard.appendChild(privateToggle);
  privateCard.appendChild(privateBody);

  function updatePrivateCount() {
    const filled =
      (nameInput.value.trim() ? 1 : 0) +
      (phoneInput.value.trim() ? 1 : 0) +
      (addressInput.value.trim() ? 1 : 0);
    privateStatus.textContent = filled > 0 ? filled + " of 3 filled" : "Optional";
    privateStatus.classList.toggle("has-value", filled > 0);
  }

  [nameInput, phoneInput, addressInput].forEach(function (inp) {
    inp.addEventListener("input", updatePrivateCount);
  });

  privateToggle.addEventListener("click", function () {
    isPrivateOpen = !isPrivateOpen;
    privateBody.hidden = !isPrivateOpen;
    privateCard.classList.toggle("is-open", isPrivateOpen);
    privateToggle.setAttribute("aria-expanded", String(isPrivateOpen));
  });

  panelBody.appendChild(caseSection);
  panelBody.appendChild(privateCard);

  // Compact footer with short hint + live character meter against 1000-char prompt limit
  const footerRow = document.createElement("div");
  footerRow.className = "draft-panel-footer";

  const hintEl = document.createElement("div");
  hintEl.className = "draft-inline-hint";
  hintEl.textContent = "No names or phone numbers in facts below.";

  const charMeter = document.createElement("span");
  charMeter.className = "draft-char-meter";
  charMeter.textContent = "0 / " + MAX_QUESTION_LEN;

  footerRow.appendChild(hintEl);
  footerRow.appendChild(charMeter);

  const errorEl = document.createElement("div");
  errorEl.className = "draft-inline-error";
  errorEl.setAttribute("role", "alert");
  errorEl.hidden = true;

  draftPanel.appendChild(panelTop);
  draftPanel.appendChild(panelBody);
  draftPanel.appendChild(footerRow);
  draftPanel.appendChild(errorEl);

  composerShell.insertBefore(draftPanel, composerPill);

  function updateCharMeter() {
    const promptLen = buildPrompt(
      draftKind,
      dateInput.value.trim(),
      placeInput.value.trim(),
      questionInput.value.trim()
    ).length;
    const displayLen = questionInput.value.trim() ? promptLen : 0;
    charMeter.textContent = displayLen + " / " + MAX_QUESTION_LEN;
    charMeter.classList.toggle("is-near-limit", displayLen > 850 && displayLen <= MAX_QUESTION_LEN);
    charMeter.classList.toggle("is-over-limit", displayLen > MAX_QUESTION_LEN);
  }

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.hidden = false;
  }

  function clearError() {
    errorEl.textContent = "";
    errorEl.hidden = true;
  }

  function getDraftPlaceholder() {
    return draftKind === "consumer" ? CONSUMER_PLACEHOLDER : POLICE_PLACEHOLDER;
  }

  function setKind(nextKind) {
    draftKind = nextKind === "consumer" ? "consumer" : "police";
    const isConsumer = draftKind === "consumer";
    policeTab.classList.toggle("active", !isConsumer);
    policeTab.setAttribute("aria-checked", String(!isConsumer));
    consumerTab.classList.toggle("active", isConsumer);
    consumerTab.setAttribute("aria-checked", String(isConsumer));
    clearError();
    if (isDraftMode) {
      questionInput.setAttribute("placeholder", getDraftPlaceholder());
      updateCharMeter();
    }
  }

  policeTab.addEventListener("click", function () {
    setKind("police");
  });

  consumerTab.addEventListener("click", function () {
    setKind("consumer");
  });

  questionInput.addEventListener("input", function () {
    if (isDraftMode) {
      if (!errorEl.hidden) clearError();
      updateCharMeter();
    }
  });

  placeInput.addEventListener("input", function () {
    if (isDraftMode) updateCharMeter();
  });

  dateInput.addEventListener("input", function () {
    if (isDraftMode) updateCharMeter();
  });

  function setDraftMode(active) {
    isDraftMode = Boolean(active);
    draftPanel.hidden = !isDraftMode;
    modeChip.hidden = !isDraftMode;
    composerPill.classList.toggle("is-draft-mode", isDraftMode);
    if (stageEl) stageEl.classList.toggle("is-draft-open", isDraftMode);
    if (sourcesToggle) sourcesToggle.hidden = isDraftMode;
    if (composerDraftPill) composerDraftPill.setAttribute("aria-pressed", String(isDraftMode));
    clearError();

    if (isDraftMode) {
      updatePrivateCount();
      updateCharMeter();
      questionInput.setAttribute("placeholder", getDraftPlaceholder());
      questionInput.setAttribute("aria-label", "Describe what happened without personal names or phone numbers");
      sendBtn.setAttribute("aria-label", "Draft complaint");
      sendBtn.title = "Draft complaint";
      sendBtn.disabled = false;
    } else {
      questionInput.setAttribute("placeholder", DEFAULT_PLACEHOLDER);
      questionInput.setAttribute("aria-label", "Describe your situation");
      sendBtn.setAttribute("aria-label", "Send question");
      sendBtn.title = "Send";
      sendBtn.disabled = questionInput.value.trim().length === 0;
    }
  }

  // Trigger Draft Mode from "+" menu
  if (draftBtn) {
    draftBtn.addEventListener("click", function () {
      if (quickMenu) quickMenu.hidden = true;
      if (plusBtn) plusBtn.setAttribute("aria-expanded", "false");
      setDraftMode(true);
      questionInput.focus();
    });
  }

  // Escape exits Draft Mode
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && isDraftMode) {
      setDraftMode(false);
    }
  });

  function buildPrompt(kind, dateVal, placeVal, factsText) {
    const safeDate = dateVal || "not provided";
    const safePlace = placeVal || "not provided";
    const safeFacts = factsText || "not provided";
    return (
      "Draft a " + kind + " complaint. " +
      "Incident date: " + safeDate + ". " +
      "Incident place: " + safePlace + ". " +
      "What happened: " + safeFacts + ". " +
      "Use [YOUR NAME], [YOUR ADDRESS] and [YOUR PHONE] as placeholders."
    );
  }

  function applyLocalPlaceholders(letterText, privateDetails) {
    let out = typeof letterText === "string" ? letterText : "";
    if (!privateDetails || typeof privateDetails !== "object") return out;

    if (privateDetails.name) {
      out = out.replace(/\[\s*YOUR\s+NAME\s*\]/gi, privateDetails.name);
    }
    if (privateDetails.address) {
      out = out.replace(/\[\s*YOUR\s+ADDRESS\s*\]/gi, privateDetails.address);
    }
    if (privateDetails.phone) {
      out = out.replace(/\[\s*YOUR\s+PHONE\s*\]/gi, privateDetails.phone);
    }
    return out;
  }

  // Clean integration API called by script.js
  window.specterDraft = {
    isActive: function () {
      return isDraftMode;
    },
    prepareRequest: function (factsText) {
      clearError();
      const trimmedFacts = (factsText || "").trim();
      if (!trimmedFacts) {
        showError("Please describe what happened in the message box before sending.");
        questionInput.focus();
        return { error: true };
      }

      const dateVal = dateInput.value.trim();
      const placeVal = placeInput.value.trim();
      const prompt = buildPrompt(draftKind, dateVal, placeVal, trimmedFacts);

      if (prompt.length > MAX_QUESTION_LEN) {
        const over = prompt.length - MAX_QUESTION_LEN;
        showError(
          "Your complaint request is too long (" + prompt.length + "/" + MAX_QUESTION_LEN +
          " characters). Please shorten your description by " + over + " characters."
        );
        questionInput.focus();
        return { error: true };
      }

      // Kept strictly in memory for local placeholder substitution after response arrives
      const privateDetails = {
        name: nameInput.value.trim(),
        address: addressInput.value.trim(),
        phone: phoneInput.value.trim()
      };

      setDraftMode(false);
      return {
        error: false,
        prompt: prompt,
        privateDetails: privateDetails
      };
    },
    applyPlaceholders: applyLocalPlaceholders
  };
})();
