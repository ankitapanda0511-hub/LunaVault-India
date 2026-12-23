function switchTab(tabName) {
  const sections = document.getElementsByClassName("tab-section");
  for (let i = 0; i < sections.length; i++) sections[i].style.display = "none";
  const buttons = document.getElementsByClassName("tab-btn");
  for (let i = 0; i < buttons.length; i++) buttons[i].classList.remove("active");
  document.getElementById("tab-" + tabName).style.display = "block";
  document.getElementById("btn-" + tabName).classList.add("active");
}

let timerSeconds = 25 * 60;
let timerInterval = null;

function updateTimerUI() {
  const m = Math.floor(timerSeconds / 60).toString().padStart(2, "0");
  const s = (timerSeconds % 60).toString().padStart(2, "0");
  document.getElementById("timer-display").innerText = m + ":" + s;
}

function startTimer() {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    if (timerSeconds > 0) {
      timerSeconds--;
      updateTimerUI();
    } else {
      clearInterval(timerInterval);
      timerInterval = null;
      alert("Time is up! Take a 5-minute break.");
    }
  }, 1000);
}

function pauseTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

function resetTimer(mins) {
  pauseTimer();
  timerSeconds = mins * 60;
  updateTimerUI();
}

let audioCtx = null;
let noiseNode = null;
let isNoisePlaying = false;

function toggleNoise() {
  const btn = document.getElementById("noise-btn");
  if (!isNoisePlaying) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const bufferSize = 2 * audioCtx.sampleRate;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 2.5;
    }
    noiseNode = audioCtx.createBufferSource();
    noiseNode.buffer = noiseBuffer;
    noiseNode.loop = true;
    noiseNode.connect(audioCtx.destination);
    noiseNode.start(0);
    isNoisePlaying = true;
    btn.innerText = "Brown Noise: ON";
  } else {
    if (noiseNode) noiseNode.stop();
    if (audioCtx) audioCtx.close();
    isNoisePlaying = false;
    btn.innerText = "Brown Noise: OFF";
  }
}

function generateSprint() {
  const mood = document.getElementById("sprint-mood").value;
  const sub = document.getElementById("sprint-sub").value;
  const box = document.getElementById("sprint-result");
  box.style.display = "block";
  let s1 = mood === "lazy" ? "0-10m: Put phone away and read ONLY headings." : "0-10m: Write down the 3 exact sub-topics to cover.";
  let s2 = sub === "numerical" ? "10-45m: Solve 8 past-year numericals with timer on." : "10-45m: Read 1 NCERT section and write key points from memory.";
  let s3 = "45-60m: Check answers and log mistakes in your notebook.";
  box.innerText = "60-Min Sprint:\n- " + s1 + "\n- " + s2 + "\n- " + s3;
}

window.onload = function() {
  const saved = localStorage.getItem("lunavault_scratchpad");
  if (saved) document.getElementById("scratchpad").value = saved;
  loadSubjectNotes();
};
function savePad() {
  localStorage.setItem("lunavault_scratchpad", document.getElementById("scratchpad").value);
}
function calcBestOfFive() {
  const inputs = document.getElementsByClassName("mark-in");
  let marks = [];
  for (let i = 0; i < inputs.length; i++) {
    const val = parseFloat(inputs[i].value);
    if (!isNaN(val) && val >= 0 && val <= 100) marks.push(val);
  }
  const box = document.getElementById("perc-result");
  box.style.display = "block";
  if (marks.length < 5) { box.innerText = "Enter at least 5 valid subject marks (0-100)."; return; }
  marks.sort((a, b) => b - a);
  const sum = marks.slice(0, 5).reduce((a, b) => a + b, 0);
  const pct = (sum / 5).toFixed(2);
  const dropNote = marks.length === 6 ? " (Dropped lowest subject: " + marks[5] + ")" : "";
  box.innerText = "Best-of-5 Percentage: " + pct + "% (" + sum + "/500)" + dropNote;
}

function calcTargetMarks() {
  const internal = parseFloat(document.getElementById("internal-marks").value);
  const target = parseFloat(document.getElementById("target-percent").value);
  const box = document.getElementById("target-result");
  box.style.display = "block";
  if (isNaN(internal) || isNaN(target)) { box.innerText = "Enter both internal marks and target percentage."; return; }
  const needed = target - internal;
  if (needed > 80) {
    box.innerText = "Needed: " + needed + "/80 - Exceeds max theory marks (80). Max possible overall is " + (internal + 80) + "%.";
  } else if (needed <= 27) {
    box.innerText = "Needed: " + Math.max(27, needed) + "/80 - Note: CBSE requires at least 27/80 (33%) in theory to pass.";
  } else {
    box.innerText = "You need " + needed + " out of 80 in your final theory exam to hit " + target + "% overall.";
  }
}

function calcAttendance() {
  const held = parseFloat(document.getElementById("att-held").value);
  const attended = parseFloat(document.getElementById("att-attended").value);
  const box = document.getElementById("att-result");
  box.style.display = "block";
  if (!held || isNaN(attended) || attended > held) { box.innerText = "Enter valid class counts."; return; }
  const currentPct = ((attended / held) * 100).toFixed(1);
  if (attended / held >= 0.75) {
    const canMiss = Math.floor((attended - 0.75 * held) / 0.75);
    box.innerText = "Current Attendance: " + currentPct + "% - You can safely miss up to " + canMiss + " upcoming classes and stay at 75%.";
  } else {
    const mustAttend = Math.ceil((0.75 * held - attended) / 0.25);
    box.innerText = "Current Attendance: " + currentPct + "% - You need to attend the next " + mustAttend + " classes in a row to reach 75%.";
  }
}

function calcTriage() {
  const ch = parseFloat(document.getElementById("chapters-left").value);
  const days = parseFloat(document.getElementById("days-left").value);
  const box = document.getElementById("triage-result");
  box.style.display = "block";
  if (!ch || !days) { box.innerText = "Enter valid chapters and days."; return; }
  const pace = (ch / days).toFixed(1);
  box.innerText = "Daily Pace: " + pace + " chapters/day - " + (pace > 2 ? "Switch to 80/20 Mode: Highlighted NCERT + 5-year PYQs only." : "Steady pace: Full NCERT + back exercises + PYQs.");
}

function showTimeSplit() {
  const box = document.getElementById("triage-result");
  box.style.display = "block";
  box.innerText = "Optimal 3-Hour (180 Min) Board Paper Split:\n- 0-15m (Reading): Mark easy questions & choices.\n- 15-40m (25m): 1-Mark MCQs.\n- 40-105m (65m): 2-Mark & 3-Mark Short Answers.\n- 105-165m (60m): 5-Mark Long Answers & Case Studies.\n- 165-180m (15m): Final check & underline keywords.";
}

function loadSubjectNotes() {
  const cls = document.getElementById("note-class").value;
  const sub = document.getElementById("note-subject").value;
  const box = document.getElementById("notes-output");

  const cbseBase = "https://" + "cbseacademic.nic.in";
  const sqpUrl = cbseBase + (cls === "12" ? "/SQP_CLASSXII_2024-25.html" : "/SQP_CLASSX_2024-25.html");
  const qbUrl = cbseBase + (cls === "12" ? "/qbclass12.html" : "/qbclass10.html");
  const ncertUrl = "https://" + "epathshala.nic.in";
  const dikshaUrl = "https://" + "diksha.gov.in";
  const ntaUrl = "https://" + "www.nta.ac.in/Downloads";

  const tips = {
    physics: cls === "12" ? "Electrostatics, Current Electricity, Optics & Modern Physics carry ~55% weightage." : "Light, Electricity & Magnetic Effects carry highest numerical weightage.",
    chemistry: cls === "12" ? "Named Reactions, Aldehydes/Ketones, Electrochemistry & Coordination Compounds are top-scoring." : "Chemical Reactions, Carbon Compounds & Metals/Non-Metals—practice balancing equations.",
    maths: cls === "12" ? "Calculus is 35/80 marks alone. Master NCERT Miscellaneous exercises." : "Triangles, Trigonometry, Quadratic Equations & Statistics—solve NCERT Exemplar MCQs.",
    biology: cls === "12" ? "Genetics, Biotechnology & Ecology make up ~45+ marks. Read every NCERT diagram label." : "Life Processes, Control & Coordination, and Heredity—practice labeled diagrams.",
    commerce: "Practice Balance Sheet formats, Cash Flow adjustments & Ratio formulas daily.",
    humanities: "Use NCERT timeline boxes, map work (5 guaranteed marks), and bullet-point headings.",
    english: "Memorize exact Notice/Letter/Article formats and quote chapter themes directly."
  };

  box.innerHTML =
    "<strong>Class " + cls + " — " + sub.toUpperCase() + " Official Vault:</strong><br>" +
    "• <strong>Free CBSE Sample Papers (SQPs) & Marking Scheme:</strong> <a href='" + sqpUrl + "' target='_blank'>Download Class " + cls + " SQPs ↗</a><br>" +
    "• <strong>Official CBSE Competency Question Bank:</strong> <a href='" + qbUrl + "' target='_blank'>Open Class " + cls + " Question Bank ↗</a><br>" +
    "• <strong>Free NCERT Textbooks & Exemplars:</strong> <a href='" + ncertUrl + "' target='_blank'>NCERT ePathshala ↗</a> | <a href='" + dikshaUrl + "' target='_blank'>DIKSHA Quizzes ↗</a><br>" +
    "• <strong>NTA JEE/NEET/CUET Past Papers:</strong> <a href='" + ntaUrl + "' target='_blank'>NTA Official Archive ↗</a><br>" +
    "• <strong>80/20 Exam Tip:</strong> " + tips[sub];
}


function filterCareers() {
  const sel = document.getElementById("stream-filter").value;
  const items = document.getElementsByClassName("career-item");
  for (let i = 0; i < items.length; i++) {
    items[i].style.display = (sel === "all" || items[i].getAttribute("data-stream").includes(sel)) ? "block" : "none";
  }
}

function checkScam() {
  const val = document.getElementById("scam-type").value;
  const box = document.getElementById("scam-result");
  const msgs = {
    intern: "SCAM RED FLAG: Real internships pay YOU—never pay a registration or certificate fee.",
    telegram: "SCAM RED FLAG: Classic prepaid task scam. They pay ₹150 once, then demand ₹5,000+ to unlock bigger payouts.",
    upi: "SCAM RED FLAG: You NEVER scan a QR code or enter your UPI PIN to RECEIVE money. Report cyber fraud at 1930.",
    bank: "SAFE GUIDE: Students aged 10+ can open a zero-balance Minor Account at SBI, HDFC, or Kotak using Aadhaar + PAN + Parent KYC."
  };
  box.innerText = msgs[val];
}

function globalSearch() {
  const q = document.getElementById("global-search").value.toLowerCase().trim();
  const sections = document.getElementsByClassName("tab-section");
  const cards = document.getElementsByClassName("searchable");
  if (q === "") {
    switchTab("focus");
    for (let i = 0; i < cards.length; i++) cards[i].style.display = "block";
    return;
  }
  for (let i = 0; i < sections.length; i++) sections[i].style.display = "block";
  for (let i = 0; i < cards.length; i++) {
    cards[i].style.display = cards[i].innerText.toLowerCase().includes(q) ? "block" : "none";
  }
}

function shareVault() {
  const text = "Check out LunaVault India — a free, zero-ad Class 10-12 Student Survival OS (Pomodoro + Brown Noise, Best-of-5 & Attendance Calculators, Subject Notes & Question Banks, Career Matrix & Scam Shield): " + window.location.href;
  if (navigator.share) {
    navigator.share({ title: "LunaVault India", text: text });
  } else {
    navigator.clipboard.writeText(text);
    alert("Share message copied! Paste it into your class WhatsApp group.");
  }
}
const TRACK_URL = "https://api." + "counterapi.dev/v1/lunavault-india-os/tools-used";

fetch(TRACK_URL)
  .then(function(r) { return r.json(); })
  .then(function(d) {
    var el = document.getElementById("usage-count");
    var num = d.count || d.value || 1;
    if (el) el.innerText = num;
  })
  .catch(function() {
    var el = document.getElementById("usage-count");
    if (el) el.innerText = "1";
  });

function logToolUse() {
  fetch(TRACK_URL + "/up")
    .then(function(r) { return r.json(); })
    .then(function(d) {
      var el = document.getElementById("usage-count");
      var num = d.count || d.value;
      if (el && num) el.innerText = num;
    });
}
var chatHistory = JSON.parse(localStorage.getItem("lunavault_chat_history") || "[]");

function renderChatHistory() {
  var area = document.getElementById("chat-messages");
  if (!area) return;
  area.innerHTML = "<div style='background:#f4f4f5; padding:8px 10px; border-radius:8px; margin-bottom:8px;'>Hey! Pick any mode above—ask a study doubt, get tea-style explanations, make notes, or just vent. Your chat saves automatically.</div>";
  for (var i = 0; i < chatHistory.length; i++) {
    var m = chatHistory[i];
    if (m.role === "user") {
      area.innerHTML += "<div style='background:#18181b; color:#fff; padding:8px 10px; border-radius:8px; margin-bottom:8px; text-align:right;'>" + m.text + "</div>";
    } else {
      area.innerHTML += "<div style='background:#f4f4f5; color:#18181b; padding:8px 10px; border-radius:8px; margin-bottom:8px;'>" + m.text + "</div>";
    }
  }
  area.scrollTop = area.scrollHeight;
}

function clearChatHistory() {
  chatHistory = [];
  localStorage.removeItem("lunavault_chat_history");
  renderChatHistory();
}

function toggleChat() {
  var box = document.getElementById("chat-box");
  box.style.display = box.style.display === "none" ? "block" : "none";
  if (box.style.display === "block") renderChatHistory();
}

async function sendChat() {
  var input = document.getElementById("chat-input");
  var mode = document.getElementById("chat-mode").value;
  var msg = input.value.trim();
  if (!msg) return;

  chatHistory.push({ role: "user", text: msg });
  localStorage.setItem("lunavault_chat_history", JSON.stringify(chatHistory));
  input.value = "";
  renderChatHistory();

  var area = document.getElementById("chat-messages");
  var loadId = "load-" + Date.now();
  area.innerHTML += "<div id='" + loadId + "' style='background:#f4f4f5; color:#71717a; padding:8px 10px; border-radius:8px; margin-bottom:8px;'>Thinking...</div>";
  area.scrollTop = area.scrollHeight;

  try {
    var res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ history: chatHistory, mode: mode })
    });
    var data = await res.json();
    chatHistory.push({ role: "model", text: data.reply });
    localStorage.setItem("lunavault_chat_history", JSON.stringify(chatHistory));
    renderChatHistory();
  } catch (e) {
    document.getElementById(loadId).innerText = "Error reaching LunaBot—try again!";
  }
}
