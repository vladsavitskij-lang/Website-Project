// =============================================
//  WordFlip — script.js
//  Lakers Edition: categories, shuffle, progress
// =============================================

// ---------- Built-in starter deck ----------
// Each card has: uk (Ukrainian), en (English), cat (category)
const BUILTIN_DECK = [
  // 🎓 Academic
  { uk: "розглядати",       en: "to consider",              cat: "Academic" },
  { uk: "підтримувати",     en: "to sustain",               cat: "Academic" },
  { uk: "наслідок",         en: "consequence",              cat: "Academic" },
  { uk: "суперечливий",     en: "controversial",            cat: "Academic" },
  { uk: "досягнення",       en: "achievement",              cat: "Academic" },
  { uk: "зумовлювати",      en: "to cause / to determine",  cat: "Academic" },
  { uk: "значний",          en: "significant",              cat: "Academic" },
  { uk: "чинник",           en: "factor",                   cat: "Academic" },
  { uk: "виникати",         en: "to arise / to emerge",     cat: "Academic" },
  { uk: "впливати",         en: "to influence",             cat: "Academic" },
  { uk: "передбачати",      en: "to assume / to foresee",   cat: "Academic" },
  { uk: "прагнення",        en: "aspiration / pursuit",     cat: "Academic" },

  // 💼 Business
  { uk: "скорочувати",      en: "to reduce",                cat: "Business" },
  { uk: "впроваджувати",    en: "to implement",             cat: "Business" },
  { uk: "надійний",         en: "reliable",                 cat: "Business" },
  { uk: "оцінювати",        en: "to assess / to evaluate",  cat: "Business" },
  { uk: "перевага",         en: "advantage",                cat: "Business" },
  { uk: "недолік",          en: "disadvantage / drawback",  cat: "Business" },

  // 💬 Everyday
  { uk: "очевидний",        en: "obvious",                  cat: "Everyday" },
  { uk: "натомість",        en: "instead",                  cat: "Everyday" },
  { uk: "переконувати",     en: "to convince",              cat: "Everyday" },
  { uk: "поступово",        en: "gradually",                cat: "Everyday" },
  { uk: "усвідомлювати",    en: "to realize",               cat: "Everyday" },
  { uk: "зіткнення",        en: "conflict / clash",         cat: "Everyday" },
  { uk: "відповідальність", en: "responsibility",           cat: "Everyday" },
  { uk: "межа",             en: "boundary / limit",         cat: "Everyday" },
  { uk: "тривожний",        en: "concerning / alarming",    cat: "Everyday" },
  { uk: "обставини",        en: "circumstances",            cat: "Everyday" },

  // 📝 Formal
  { uk: "відповідно",       en: "accordingly",              cat: "Formal" },
  { uk: "суттєво",          en: "substantially / significantly", cat: "Formal" },
];

// Predefined category order (custom categories are appended after)
const PREDEFINED_CATEGORIES = ["Academic", "Business", "Everyday", "Formal"];

// ---------- State ----------
let state = {
  allCards: [],           // full merged deck with learned status
  selectedCategories: [], // empty = "All"
  session: {
    queue: [],
    current: 0,
    knewCount: 0,
    learningCount: 0,
    isFlipped: false,
  }
};

// ---------- localStorage helpers ----------
const STORAGE_KEY = "wordflip_progress";

function loadStorage() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { learned: [], custom: [] };
  } catch {
    return { learned: [], custom: [] };
  }
}

function saveStorage(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ---------- Build the full deck ----------
function buildDeck() {
  const stored = loadStorage();
  const learnedSet = new Set(stored.learned);

  const builtIn = BUILTIN_DECK.map((c, i) => ({
    id: `b${i}`,
    uk: c.uk,
    en: c.en,
    cat: c.cat,
    learned: learnedSet.has(`b${i}`),
    custom: false,
  }));

  const custom = (stored.custom || []).map(c => ({
    ...c,
    learned: learnedSet.has(c.id),
    custom: true,
  }));

  state.allCards = [...builtIn, ...custom];
}

// ---------- Get all categories present in the deck ----------
function getAllCategories() {
  const cats = new Set(state.allCards.map(c => c.cat).filter(Boolean));
  // Sort: predefined first (in order), then custom alphabetically
  const predefined = PREDEFINED_CATEGORIES.filter(c => cats.has(c));
  const custom = [...cats].filter(c => !PREDEFINED_CATEGORIES.includes(c)).sort();
  return [...predefined, ...custom];
}

// ---------- Mark a card as learned / not learned ----------
function setLearned(cardId, learned) {
  const stored = loadStorage();
  if (learned) {
    if (!stored.learned.includes(cardId)) stored.learned.push(cardId);
  } else {
    stored.learned = stored.learned.filter(id => id !== cardId);
  }
  saveStorage(stored);
  const card = state.allCards.find(c => c.id === cardId);
  if (card) card.learned = learned;
}

// ---------- Shuffle helper (Fisher-Yates) ----------
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Navigation ----------
function showView(viewId) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");
  window.scrollTo(0, 0);
}

// ---------- HOME VIEW ----------
function renderHome() {
  buildDeck();

  // Filter cards for stats based on selected categories
  const filtered = getFilteredCards();
  const total    = state.allCards.length;
  const totalFiltered = filtered.length;
  const learned  = filtered.filter(c => c.learned).length;
  const remaining = totalFiltered - learned;

  // Overall stats always show the full deck totals
  const globalLearned   = state.allCards.filter(c => c.learned).length;
  const globalRemaining = total - globalLearned;
  const pct = total > 0 ? Math.round((globalLearned / total) * 100) : 0;

  document.getElementById("stat-total").textContent = total;
  document.getElementById("stat-learned").textContent = globalLearned;
  document.getElementById("stat-remaining").textContent = globalRemaining;
  document.getElementById("home-progress-bar").style.width = pct + "%";
  document.getElementById("home-progress-label").textContent = pct + "% learned";

  renderCategoryPills();

  // Start button shows how many cards will be in session
  const startBtn = document.getElementById("btn-start");
  const sessionCount = filtered.filter(c => !c.learned).length;

  if (sessionCount === 0 && total > 0) {
    startBtn.textContent = "🏆 All learned in selection!";
    startBtn.disabled = true;
    startBtn.style.opacity = "0.6";
  } else {
    startBtn.textContent = `▶ Start Session (${sessionCount} card${sessionCount !== 1 ? "s" : ""})`;
    startBtn.disabled = false;
    startBtn.style.opacity = "1";
  }

  showView("view-home");
}

// ---------- Category pills on home screen ----------
function renderCategoryPills() {
  const pills = document.getElementById("category-pills");
  pills.innerHTML = "";

  const categories = getAllCategories();

  // "All" pill
  const allPill = document.createElement("button");
  allPill.className = "category-pill all-pill" +
    (state.selectedCategories.length === 0 ? " selected" : "");
  allPill.textContent = "🌐 All";
  allPill.addEventListener("click", () => {
    state.selectedCategories = [];
    renderHome();
  });
  pills.appendChild(allPill);

  // One pill per category
  categories.forEach(cat => {
    const pill = document.createElement("button");
    pill.className = "category-pill" +
      (state.selectedCategories.includes(cat) ? " selected" : "");
    pill.textContent = catEmoji(cat) + " " + cat;
    pill.addEventListener("click", () => toggleCategory(cat));
    pills.appendChild(pill);
  });
}

function toggleCategory(cat) {
  const idx = state.selectedCategories.indexOf(cat);
  if (idx === -1) {
    state.selectedCategories.push(cat);
  } else {
    state.selectedCategories.splice(idx, 1);
  }
  renderHome();
}

// Returns cards filtered by selected categories (all if none selected)
function getFilteredCards() {
  if (state.selectedCategories.length === 0) return state.allCards;
  return state.allCards.filter(c => state.selectedCategories.includes(c.cat));
}

// Small emoji per category for visual flair
function catEmoji(cat) {
  const map = {
    Academic: "🎓",
    Business: "💼",
    Everyday: "💬",
    Formal:   "📝",
  };
  return map[cat] || "🏷️";
}

// ---------- SESSION VIEW ----------
function startSession() {
  const remaining = getFilteredCards().filter(c => !c.learned);
  if (remaining.length === 0) return;

  state.session = {
    queue: shuffle(remaining),
    current: 0,
    knewCount: 0,
    learningCount: 0,
    isFlipped: false,
  };

  // Show category badge
  const badge = document.getElementById("session-category-badge");
  badge.innerHTML = "";
  if (state.selectedCategories.length === 0) {
    badge.innerHTML = '<span class="badge">🌐 All categories</span>';
  } else {
    state.selectedCategories.forEach(cat => {
      const b = document.createElement("span");
      b.className = "badge";
      b.textContent = catEmoji(cat) + " " + cat;
      badge.appendChild(b);
    });
  }

  showView("view-session");
  renderSessionCard();
}

function renderSessionCard() {
  const { queue, current } = state.session;
  const card = queue[current];
  const total = queue.length;

  document.getElementById("session-counter").textContent = `${current + 1} / ${total}`;
  const pct = (current / total) * 100;
  document.getElementById("session-progress-bar").style.width = pct + "%";

  document.getElementById("card-front-word").textContent = card.uk;
  document.getElementById("card-back-word").textContent = card.en;

  // Reset flip state
  state.session.isFlipped = false;
  document.getElementById("flashcard").classList.remove("flipped");
  document.getElementById("rating-buttons").classList.remove("visible");
  document.getElementById("flip-prompt").classList.remove("hidden");
}

function flipCard() {
  if (state.session.isFlipped) return;
  state.session.isFlipped = true;
  document.getElementById("flashcard").classList.add("flipped");
  document.getElementById("rating-buttons").classList.add("visible");
  document.getElementById("flip-prompt").classList.add("hidden");
}

function rateCard(knew) {
  const card = state.session.queue[state.session.current];

  if (knew) {
    state.session.knewCount++;
    setLearned(card.id, true);
  } else {
    state.session.learningCount++;
  }

  state.session.current++;

  if (state.session.current >= state.session.queue.length) {
    showSummary();
  } else {
    renderSessionCard();
  }
}

// Shuffle the cards that haven't been seen yet in this session
function shuffleRemaining() {
  const { queue, current } = state.session;
  if (current >= queue.length - 1) return; // nothing left to shuffle

  // Keep cards up to (but not including) current, then shuffle the rest
  const seen = queue.slice(0, current);
  const remaining = shuffle(queue.slice(current));
  state.session.queue = [...seen, ...remaining];

  // Visual feedback: briefly rotate the shuffle button
  const btn = document.getElementById("btn-shuffle");
  btn.style.transform = "rotate(360deg)";
  setTimeout(() => { btn.style.transform = ""; }, 400);

  // Re-render current card (it's now a different card)
  renderSessionCard();
}

// ---------- SUMMARY VIEW ----------
function showSummary() {
  const { knewCount, learningCount } = state.session;
  const total = knewCount + learningCount;
  const pct = total > 0 ? Math.round((knewCount / total) * 100) : 0;

  let emoji, message;
  if (pct === 100) { emoji = "🏆"; message = "Perfect session! You knew every card."; }
  else if (pct >= 70) { emoji = "🎉"; message = "Great work! You're really making progress."; }
  else if (pct >= 40) { emoji = "💪"; message = "Good effort! Keep practicing the tricky ones."; }
  else               { emoji = "📚"; message = "Keep it up — repetition is the key to learning!"; }

  document.getElementById("summary-emoji").textContent = emoji;
  document.getElementById("summary-title").textContent = "Session Complete!";
  document.getElementById("summary-message").textContent = message;
  document.getElementById("summary-knew").textContent = knewCount;
  document.getElementById("summary-learning").textContent = learningCount;

  showView("view-summary");
}

// ---------- MY WORDS VIEW ----------
function renderMyWords() {
  const stored = loadStorage();
  const custom = stored.custom || [];

  // Populate the category datalist with all known categories
  const datalist = document.getElementById("category-suggestions");
  datalist.innerHTML = "";
  getAllCategories().forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    datalist.appendChild(opt);
  });

  document.getElementById("custom-count").textContent = `(${custom.length})`;

  const container = document.getElementById("custom-cards-container");
  container.innerHTML = "";

  if (custom.length === 0) {
    container.innerHTML = '<p class="empty-state">No custom cards yet. Add your first one above!</p>';
    return;
  }

  custom.forEach(card => {
    const item = document.createElement("div");
    item.className = "custom-card-item";
    item.innerHTML = `
      <div class="custom-card-info">
        <div class="custom-card-words">
          <span class="custom-card-uk">${escapeHTML(card.uk)}</span>
          <span class="custom-card-sep">→</span>
          <span class="custom-card-en">${escapeHTML(card.en)}</span>
        </div>
        ${card.cat ? `<span class="custom-card-category">${catEmoji(card.cat)} ${escapeHTML(card.cat)}</span>` : ""}
      </div>
      <button class="btn-delete" data-id="${card.id}" title="Delete">✕</button>
    `;
    container.appendChild(item);
  });

  container.querySelectorAll(".btn-delete").forEach(btn => {
    btn.addEventListener("click", () => deleteCustomCard(btn.dataset.id));
  });
}

function addCustomCard() {
  const ukInput  = document.getElementById("input-ukrainian");
  const enInput  = document.getElementById("input-english");
  const catInput = document.getElementById("input-category");
  const errorEl  = document.getElementById("form-error");

  const uk  = ukInput.value.trim();
  const en  = enInput.value.trim();
  const cat = catInput.value.trim() || "Custom"; // default category if blank

  if (!uk || !en) {
    errorEl.textContent = "Please fill in both the Ukrainian and English fields.";
    return;
  }

  const stored = loadStorage();
  const newCard = { id: `c${Date.now()}`, uk, en, cat };
  stored.custom = stored.custom || [];
  stored.custom.push(newCard);
  saveStorage(stored);

  ukInput.value  = "";
  enInput.value  = "";
  catInput.value = "";
  errorEl.textContent = "";

  buildDeck();
  renderMyWords();
}

function deleteCustomCard(id) {
  const stored = loadStorage();
  stored.custom  = (stored.custom  || []).filter(c => c.id !== id);
  stored.learned = (stored.learned || []).filter(lid => lid !== id);
  saveStorage(stored);
  buildDeck();
  renderMyWords();
}

// Prevent XSS when inserting user-entered text via innerHTML
function escapeHTML(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ---------- Event Listeners ----------
document.addEventListener("DOMContentLoaded", () => {

  // Home
  document.getElementById("btn-start").addEventListener("click", startSession);

  document.getElementById("btn-my-words").addEventListener("click", () => {
    buildDeck();
    renderMyWords();
    showView("view-my-words");
  });

  document.getElementById("btn-reset").addEventListener("click", () => {
    if (confirm("Reset all progress? Learned cards return to 'remaining'. Custom cards are kept.")) {
      const stored = loadStorage();
      stored.learned = [];
      saveStorage(stored);
      state.selectedCategories = [];
      renderHome();
    }
  });

  // Session
  document.getElementById("card-scene").addEventListener("click", flipCard);
  document.getElementById("btn-knew").addEventListener("click", () => rateCard(true));
  document.getElementById("btn-learning").addEventListener("click", () => rateCard(false));
  document.getElementById("btn-shuffle").addEventListener("click", shuffleRemaining);

  document.getElementById("btn-back-session").addEventListener("click", () => {
    if (confirm("Leave this session? Your progress so far will be saved.")) {
      renderHome();
    }
  });

  // Summary
  document.getElementById("btn-session-again").addEventListener("click", startSession);
  document.getElementById("btn-home-from-summary").addEventListener("click", renderHome);

  // My Words
  document.getElementById("btn-add-word").addEventListener("click", addCustomCard);
  document.getElementById("input-english").addEventListener("keydown", e => {
    if (e.key === "Enter") addCustomCard();
  });
  document.getElementById("btn-back-words").addEventListener("click", renderHome);

  // Boot
  renderHome();
});
