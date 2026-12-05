// =========================================
// INTERACTIVE ROMANTIC DATE PLANNER & TICKET GENERATOR
// js/sections/datePlanner.js (Supabase)
// =========================================
import { addTicket } from "../data/ticketsStore.js";

const CUTE_MASCOTS = {
    step1: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z"/><path d="M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M8.5 8.5a0.5 0.5 0 1 0 1 1"/><path d="M15.5 8.5a0.5 0.5 0 1 1-1-1"/></svg>`,
    step2: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`,
    step3: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
    step4: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="12 2 22 12 12 22 2 12"/><polyline points="2 12 12 22 22 12"/></svg>`,
    step5: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z"/></svg>`,
    step6: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z"/><path d="M13 5v2"/><path d="M13 11v2"/><path d="M13 17v2"/></svg>`
};

const DODGE_TEXTS = [
    "Pikir-pikir dulu... 🤔",
    "Yakin nih? 🥺",
    "Coba klik Yes! 💖",
    "Gak bisa nolak hihi! 🙈",
    "Tekan yang merah dong! 🌸",
    "Aku makin maksa nih! 😜",
    "Udah deh, klik Yes aja! ✨"
];

let state = {
    step: 1,
    dodgeCount: 0,
    day: "Sabtu Ini",
    time: "Malam (19:30 WIB)",
    location: null,
    gift: null,
    after: null,
    countdownInterval: null
};

export function initDatePlanner() {
    const cardContainer = document.getElementById("planner-card-container");
    if (!cardContainer) return;

    renderStep();

    // Mode Toggle Handlers
    const tabPlanner = document.getElementById("tab-planner");
    const tabCollection = document.getElementById("tab-collection");
    const stagePlanner = document.getElementById("date-planner-stage");
    const stageCollection = document.getElementById("tickets-container-stage");

    if (tabPlanner && tabCollection && stagePlanner && stageCollection) {
        tabPlanner.addEventListener("click", () => {
            tabPlanner.classList.add("is-active");
            tabCollection.classList.remove("is-active");
            stagePlanner.style.display = "block";
            stageCollection.style.display = "none";
        });

        tabCollection.addEventListener("click", () => {
            tabCollection.classList.add("is-active");
            tabPlanner.classList.remove("is-active");
            stagePlanner.style.display = "none";
            stageCollection.style.display = "grid";
        });
    }
}

async function renderStep() {
    const container = document.getElementById("planner-card-container");
    if (!container) return;

    if (state.countdownInterval) {
        clearInterval(state.countdownInterval);
        state.countdownInterval = null;
    }

    switch (state.step) {
        case 1:
            renderStep1(container);
            break;
        case 2:
            renderStep2(container);
            break;
        case 3:
            renderStep3(container);
            break;
        case 4:
            renderStep4(container);
            break;
        case 5:
            renderStep5(container);
            break;
        case 6:
            await renderStep6(container);
            break;
        default:
            renderStep1(container);
    }
}

function renderProgressDots() {
    let dotsHtml = `<div class="planner-progress">`;
    for (let i = 1; i <= 5; i++) {
        const activeClass = i === state.step ? "is-active" : (i < state.step ? "is-done" : "");
        dotsHtml += `<div class="planner-dot ${activeClass}"></div>`;
    }
    dotsHtml += `</div>`;
    return dotsHtml;
}

// =========================================
// STEP 1: Will you go out with me?
// =========================================
function renderStep1(container) {
    container.innerHTML = `
        ${renderProgressDots()}
        <div class="planner-mascot">${CUTE_MASCOTS.step1}</div>
        <h2 class="planner-step-title">Mau Jalan-Jalan & Kencan Bareng Aku?</h2>
        <p class="planner-step-subtitle">Ada satu jawaban paling benar di dunia ini... ✨</p>
        
        <div class="planner-arena" id="planner-arena">
            <button type="button" class="planner-btn-yes" id="btn-yes">Mau Banget! 💖</button>
            <button type="button" class="planner-btn-no" id="btn-no">Pikir-pikir Dulu... 🤔</button>
        </div>
    `;

    const btnYes = container.querySelector("#btn-yes");
    const btnNo = container.querySelector("#btn-no");
    const arena = container.querySelector("#planner-arena");

    if (btnYes) {
        btnYes.addEventListener("click", () => {
            state.step = 2;
            renderStep();
        });
    }

    if (btnNo && arena) {
        const dodge = (e) => {
            e.preventDefault();
            state.dodgeCount++;

            // Playful text shift
            const textIdx = Math.min(state.dodgeCount, DODGE_TEXTS.length - 1);
            btnNo.textContent = DODGE_TEXTS[textIdx];

            // Scale up Yes Button
            const scale = 1 + Math.min(state.dodgeCount * 0.12, 0.7);
            if (btnYes) {
                btnYes.style.transform = `scale(${scale})`;
            }

            // Move No Button to random position within arena
            btnNo.classList.add("is-dodging");
            const arenaRect = arena.getBoundingClientRect();
            const btnRect = btnNo.getBoundingClientRect();

            const maxX = Math.max(0, arenaRect.width - btnRect.width - 20);
            const maxY = Math.max(0, arenaRect.height - btnRect.height - 10);

            const randomX = Math.floor(Math.random() * maxX);
            const randomY = Math.floor(Math.random() * maxY);

            btnNo.style.left = `${randomX}px`;
            btnNo.style.top = `${randomY}px`;
        };

        btnNo.addEventListener("mouseover", dodge);
        btnNo.addEventListener("touchstart", dodge, { passive: false });
        btnNo.addEventListener("click", dodge);
    }
}

// =========================================
// STEP 2: When are you free?
// =========================================
function renderStep2(container) {
    container.innerHTML = `
        <button type="button" class="planner-back-btn" id="btn-back">← Kembali</button>
        ${renderProgressDots()}
        <div class="planner-mascot">${CUTE_MASCOTS.step2}</div>
        <h2 class="planner-step-title">Kapan Kamu Senggang?</h2>
        <p class="planner-step-subtitle">Pilih hari dan waktu terbaik untuk agenda kencan kita 🗓️</p>

        <div style="text-align:left; margin-bottom:8px; font-size:0.8rem; font-weight:700; color:var(--muted);">PILIH HARI:</div>
        <div class="planner-pills-row" id="days-row">
            <button type="button" class="planner-pill ${state.day === 'Hari Ini' ? 'is-selected' : ''}" data-val="Hari Ini">Hari Ini 🌟</button>
            <button type="button" class="planner-pill ${state.day === 'Besok' ? 'is-selected' : ''}" data-val="Besok">Besok 🌅</button>
            <button type="button" class="planner-pill ${state.day === 'Sabtu Ini' ? 'is-selected' : ''}" data-val="Sabtu Ini">Sabtu Ini ☕</button>
            <button type="button" class="planner-pill ${state.day === 'Minggu Ini' ? 'is-selected' : ''}" data-val="Minggu Ini">Minggu Ini 🍦</button>
            <button type="button" class="planner-pill ${state.day === 'Surprise Me' ? 'is-selected' : ''}" data-val="Surprise Me">Surprise Me! 🎁</button>
        </div>

        <div style="text-align:left; margin-bottom:8px; font-size:0.8rem; font-weight:700; color:var(--muted);">PILIH WAKTU:</div>
        <div class="planner-pills-row" id="times-row">
            <button type="button" class="planner-pill ${state.time.includes('Pagi') ? 'is-selected' : ''}" data-val="Pagi (09:30 WIB)">Pagi • 09:30 ☀️</button>
            <button type="button" class="planner-pill ${state.time.includes('Siang') ? 'is-selected' : ''}" data-val="Siang (12:30 WIB)">Siang • 12:30 🍧</button>
            <button type="button" class="planner-pill ${state.time.includes('Sore') ? 'is-selected' : ''}" data-val="Sore (16:30 WIB)">Sore • 16:30 🌅</button>
            <button type="button" class="planner-pill ${state.time.includes('Malam') ? 'is-selected' : ''}" data-val="Malam (19:30 WIB)">Malam • 19:30 🌙</button>
        </div>

        <button type="button" class="planner-next-btn" id="btn-next">Lanjut Ke Tempat Tujuan →</button>
    `;

    bindBackAndNext(container, 1, 3);

    // Pill selections
    container.querySelectorAll("#days-row .planner-pill").forEach(pill => {
        pill.addEventListener("click", () => {
            container.querySelectorAll("#days-row .planner-pill").forEach(p => p.classList.remove("is-selected"));
            pill.classList.add("is-selected");
            state.day = pill.getAttribute("data-val");
        });
    });

    container.querySelectorAll("#times-row .planner-pill").forEach(pill => {
        pill.addEventListener("click", () => {
            container.querySelectorAll("#times-row .planner-pill").forEach(p => p.classList.remove("is-selected"));
            pill.classList.add("is-selected");
            state.time = pill.getAttribute("data-val");
        });
    });
}

// =========================================
// STEP 3: Where are we going?
// =========================================
function renderStep3(container) {
    const LOCATIONS = [
        { id: "loc-coffee", icon: "☕", title: "Ngopi Santai", sub: "Kafe estetik & nyaman favorit kita" },
        { id: "loc-dinner", icon: "🍽️", title: "Dinner Romantis", sub: "Makan malam bertabur cahaya lilin" },
        { id: "loc-movie", icon: "🎬", title: "Nonton Bioskop", sub: "Kamu yang pilih filmnya, aku traktir!" },
        { id: "loc-beach", icon: "🌅", title: "Piknik Pantai", sub: "Menikmati angin sore & deru ombak" }
    ];

    if (!state.location) state.location = LOCATIONS[0];

    let gridHtml = LOCATIONS.map(loc => `
        <div class="planner-option-card ${state.location.id === loc.id ? 'is-selected' : ''}" data-id="${loc.id}">
            <div class="planner-opt-title"><span class="planner-opt-icon">${loc.icon}</span> ${loc.title}</div>
            <div class="planner-opt-sub">${loc.sub}</div>
        </div>
    `).join("");

    container.innerHTML = `
        <button type="button" class="planner-back-btn" id="btn-back">← Kembali</button>
        ${renderProgressDots()}
        <div class="planner-mascot">${CUTE_MASCOTS.step3}</div>
        <h2 class="planner-step-title">Mau Jalan Ke Mana Kita?</h2>
        <p class="planner-step-subtitle">Pilih destinasi kencan seru impianmu berdua 🗺️</p>

        <div class="planner-options-grid">${gridHtml}</div>

        <button type="button" class="planner-next-btn" id="btn-next">Lanjut Pilih Bawaan →</button>
    `;

    bindBackAndNext(container, 2, 4);

    container.querySelectorAll(".planner-option-card").forEach(card => {
        card.addEventListener("click", () => {
            const id = card.getAttribute("data-id");
            state.location = LOCATIONS.find(l => l.id === id);
            container.querySelectorAll(".planner-option-card").forEach(c => c.classList.remove("is-selected"));
            card.classList.add("is-selected");
        });
    });
}

// =========================================
// STEP 4: What should I bring?
// =========================================
function renderStep4(container) {
    const GIFTS = [
        { id: "gift-flowers", icon: "💐", title: "Bunga Cantik", sub: "Biar senyummu makin cerah seharian" },
        { id: "gift-sweets", icon: "🍰", title: "Cemilan Manis", sub: "Kue atau es krim buat disantap bareng" },
        { id: "gift-playlist", icon: "🎵", title: "Special Playlist", sub: "Lagu-lagu romantis buatanku khusus kamu" },
        { id: "gift-me", icon: "💖", title: "Hadirin Diri Aja", sub: "Yang penting kamu ada di sampingku" }
    ];

    if (!state.gift) state.gift = GIFTS[0];

    let gridHtml = GIFTS.map(g => `
        <div class="planner-option-card ${state.gift.id === g.id ? 'is-selected' : ''}" data-id="${g.id}">
            <div class="planner-opt-title"><span class="planner-opt-icon">${g.icon}</span> ${g.title}</div>
            <div class="planner-opt-sub">${g.sub}</div>
        </div>
    `).join("");

    container.innerHTML = `
        <button type="button" class="planner-back-btn" id="btn-back">← Kembali</button>
        ${renderProgressDots()}
        <div class="planner-mascot">${CUTE_MASCOTS.step4}</div>
        <h2 class="planner-step-title">Apa Yang Harus Aku Bawa?</h2>
        <p class="planner-step-subtitle">Hadiah manis kecil untuk melengkapi harimu 🎁</p>

        <div class="planner-options-grid">${gridHtml}</div>

        <button type="button" class="planner-next-btn" id="btn-next">Lanjut Pilihan Akhir →</button>
    `;

    bindBackAndNext(container, 3, 5);

    container.querySelectorAll(".planner-option-card").forEach(card => {
        card.addEventListener("click", () => {
            const id = card.getAttribute("data-id");
            state.gift = GIFTS.find(g => g.id === id);
            container.querySelectorAll(".planner-option-card").forEach(c => c.classList.remove("is-selected"));
            card.classList.add("is-selected");
        });
    });
}

// =========================================
// STEP 5: And then? (After-date activity)
// =========================================
function renderStep5(container) {
    const AFTERS = [
        { id: "after-icecream", icon: "🍦", title: "Beli Es Krim", sub: "Jalan santai malam sambil ngobrol manis" },
        { id: "after-stars", icon: "🌌", title: "Stargazing", sub: "Melihat bintang malam di tempat sepi" },
        { id: "after-drive", icon: "🚗", title: "Night Drive", sub: "Buka kaca mobil, dengerin lagu favorit" },
        { id: "after-secret", icon: "🤫", title: "Rahasia Manis", sub: "Biarkan jadi kejutan spesial buatmu!" }
    ];

    if (!state.after) state.after = AFTERS[0];

    let gridHtml = AFTERS.map(a => `
        <div class="planner-option-card ${state.after.id === a.id ? 'is-selected' : ''}" data-id="${a.id}">
            <div class="planner-opt-title"><span class="planner-opt-icon">${a.icon}</span> ${a.title}</div>
            <div class="planner-opt-sub">${a.sub}</div>
        </div>
    `).join("");

    container.innerHTML = `
        <button type="button" class="planner-back-btn" id="btn-back">← Kembali</button>
        ${renderProgressDots()}
        <div class="planner-mascot">${CUTE_MASCOTS.step5}</div>
        <h2 class="planner-step-title">Setelah Itu Mau Ke Mana?</h2>
        <p class="planner-step-subtitle">Penutup malam kencan yang paling berkesan ✨</p>

        <div class="planner-options-grid">${gridHtml}</div>

        <button type="button" class="planner-next-btn" id="btn-submit">Terbitkan Tiket Kencan Kita ✨</button>
    `;

    bindBackAndNext(container, 4, 6);

    container.querySelectorAll(".planner-option-card").forEach(card => {
        card.addEventListener("click", () => {
            const id = card.getAttribute("data-id");
            state.after = AFTERS.find(a => a.id === id);
            container.querySelectorAll(".planner-option-card").forEach(c => c.classList.remove("is-selected"));
            card.classList.add("is-selected");
        });
    });
}

// =========================================
// STEP 6: Issued Date Pass Ticket Voucher
// =========================================
async function renderStep6(container) {
    const couponCode = "LOVE-PASS-" + Math.floor(1000 + Math.random() * 9000);
    
    // Save generated ticket to Supabase collection automatically
    try {
        await addTicket({
            id: "ticket-" + Date.now(),
            category: "kencan",
            title: `Kencan: ${state.location?.title || 'Jalan-Jalan'}`,
            location: state.location?.title || 'Terserah Kamu',
            date: `${state.day} • ${state.time}`,
            code: couponCode,
            note: `Bawa: ${state.gift?.title || 'Senyuman'} • Penutup: ${state.after?.title || 'Es Krim'}`,
            theme: "rose",
            used: false
        });
    } catch (e) {
        // Fallback LS jika supabase gagal
        saveNewTicketToCollection({
            id: "ticket-" + Date.now(),
            category: "kencan",
            title: `Kencan: ${state.location?.title || 'Jalan-Jalan'}`,
            location: state.location?.title || 'Terserah Kamu',
            date: `${state.day} • ${state.time}`,
            code: couponCode,
            note: `Bawa: ${state.gift?.title || 'Senyuman'} • Penutup: ${state.after?.title || 'Es Krim'}`,
            theme: "rose",
            used: false
        });
    }

    container.innerHTML = `
        <div class="planner-mascot" style="width:80px;height:80px;margin-bottom:8px;">${CUTE_MASCOTS.step6}</div>
        <h2 class="planner-step-title" style="color:var(--gold);">It's a Date! 🎫</h2>
        <p class="planner-step-subtitle">Tiket kencan resmi kalian telah berhasil diterbitkan!</p>

        <div class="date-pass-voucher">
            <div class="date-pass-header">
                <span class="date-pass-badge">SPECIAL DATE PASS</span>
                <span class="date-pass-code">${couponCode}</span>
            </div>

            <div class="date-pass-title">${state.location?.icon || '💖'} ${state.location?.title || 'Kencan Romantis'}</div>

            <div class="date-pass-specs">
                <div class="date-spec-item">
                    <span class="date-spec-label">HARI / TANGGAL</span>
                    <span class="date-spec-val">${state.day}</span>
                </div>
                <div class="date-spec-item">
                    <span class="date-spec-label">WAKTU</span>
                    <span class="date-spec-val">${state.time}</span>
                </div>
                <div class="date-spec-item">
                    <span class="date-spec-label">BAWAAN</span>
                    <span class="date-spec-val">${state.gift?.icon} ${state.gift?.title}</span>
                </div>
                <div class="date-spec-item">
                    <span class="date-spec-label">SETELAH ITU</span>
                    <span class="date-spec-val">${state.after?.icon} ${state.after?.title}</span>
                </div>
            </div>

            <div class="date-pass-countdown">
                <div class="countdown-label">STARTING COUNTDOWN</div>
                <div class="countdown-timer" id="countdown-timer">02 Hari : 07 Jam : 12 Menit</div>
            </div>

            <div class="date-pass-actions">
                <button type="button" class="date-pass-btn" id="btn-save-calendar">
                    📅 Simpan Ke Kalender
                </button>
                <button type="button" class="date-pass-btn date-pass-btn--secondary" id="btn-reset-planner">
                    ✨ Buat Kencan Lagi
                </button>
            </div>
        </div>
    `;

    // Start live countdown interval
    startCountdown();

    // Calendar Modal Handler
    const btnCalendar = container.querySelector("#btn-save-calendar");
    if (btnCalendar) {
        btnCalendar.addEventListener("click", () => {
            openCalendarModal();
        });
    }

    // Reset Planner Handler
    const btnReset = container.querySelector("#btn-reset-planner");
    if (btnReset) {
        btnReset.addEventListener("click", () => {
            state.step = 1;
            state.dodgeCount = 0;
            renderStep();
        });
    }
}

function bindBackAndNext(container, backStep, nextStep) {
    const btnBack = container.querySelector("#btn-back");
    const btnNext = container.querySelector("#btn-next") || container.querySelector("#btn-submit");

    if (btnBack) {
        btnBack.addEventListener("click", () => {
            state.step = backStep;
            renderStep();
        });
    }

    if (btnNext) {
        btnNext.addEventListener("click", () => {
            state.step = nextStep;
            renderStep();
        });
    }
}

function startCountdown() {
    const timerEl = document.getElementById("countdown-timer");
    if (!timerEl) return;

    // Fixed dummy countdown for romantic aesthetic (e.g. 2 days 7 hours 15 minutes)
    let totalSeconds = 2 * 86400 + 7 * 3600 + 15 * 60;

    const updateTimer = () => {
        if (totalSeconds <= 0) {
            timerEl.textContent = "HARI INI ADALAH TANGGALNYA! 🎉";
            return;
        }
        totalSeconds--;
        const d = Math.floor(totalSeconds / 86400);
        const h = Math.floor((totalSeconds % 86400) / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;

        timerEl.textContent = `${String(d).padStart(2, '0')}D : ${String(h).padStart(2, '0')}H : ${String(m).padStart(2, '0')}M : ${String(s).padStart(2, '0')}S`;
    };

    updateTimer();
    state.countdownInterval = setInterval(updateTimer, 1000);
}

function saveNewTicketToCollection(newTicket) {
    try {
        const stored = localStorage.getItem("aurora_date_tickets");
        let tickets = stored ? JSON.parse(stored) : [];
        tickets.unshift(newTicket);
        localStorage.setItem("aurora_date_tickets", JSON.stringify(tickets));
    } catch (e) {
        console.warn("Failed to save date ticket to collection:", e);
    }
}

// =========================================
// INTERACTIVE CALENDAR MODAL
// =========================================
function openCalendarModal() {
    let modal = document.getElementById("calendar-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "calendar-modal";
        modal.className = "calendar-modal";
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div class="calendar-modal-content">
            <div class="calendar-modal-title">ADDING TO YOUR CALENDAR</div>
            <div class="calendar-month-name">Agustus 2026</div>

            <div class="calendar-grid">
                <div class="calendar-day-head">Ming</div>
                <div class="calendar-day-head">Sen</div>
                <div class="calendar-day-head">Sel</div>
                <div class="calendar-day-head">Rab</div>
                <div class="calendar-day-head">Kam</div>
                <div class="calendar-day-head">Jum</div>
                <div class="calendar-day-head">Sab</div>

                <!-- Empty offset cells for Aug 2026 (Starts on Saturday) -->
                <div class="calendar-day-cell is-empty"></div>
                <div class="calendar-day-cell is-empty"></div>
                <div class="calendar-day-cell is-empty"></div>
                <div class="calendar-day-cell is-empty"></div>
                <div class="calendar-day-cell is-empty"></div>
                <div class="calendar-day-cell is-empty"></div>

                <!-- Days 1 - 31 -->
                ${generateCalendarDaysHtml(22)}
            </div>

            <div class="calendar-note-text">
                Agenda kencan <strong>${state.location?.title || 'Kencan'}</strong> (${state.day}) berhasil ditambahkan ke kalender! Aku siap menghitung mundur bersamamu. 💖
            </div>

            <button type="button" class="calendar-confirm-btn" id="btn-close-calendar">
                Sampai Jumpa Nanti! ✨
            </button>
        </div>
    `;

    modal.classList.add("is-open");

    const closeBtn = modal.querySelector("#btn-close-calendar");
    if (closeBtn) {
        closeBtn.addEventListener("click", () => {
            modal.classList.remove("is-open");
        });
    }

    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            modal.classList.remove("is-open");
        }
    });
}

function generateCalendarDaysHtml(selectedDayNum) {
    let html = "";
    for (let d = 1; d <= 31; d++) {
        const isSel = d === selectedDayNum;
        html += `<div class="calendar-day-cell ${isSel ? 'is-selected-date' : ''}">${d}</div>`;
    }
    return html;
}
