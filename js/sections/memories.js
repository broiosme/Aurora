// =========================================
// MEMORIES SECTION — Constellation Kenangan (Supabase)
// =========================================
import { createStars, findMemoryById } from "../ui/stars.js";
import { connectStars } from "../ui/constellation.js";
import { openMemory, closeMemory } from "../ui/modal.js";
import { addMemory, deleteMemory, getAllMemoriesSync } from "../data/memories.js";

export async function initMemoriesSection() {
    const sky = document.querySelector(".sky");
    if (!sky) return;

    // Render bintang dari Supabase
    await createStars();

    // Sambungkan garis konstelasi (jika ada connections di masa depan)
    const memories = getAllMemoriesSync();
    connectStars(memories, []);

    // ScrollTrigger animation for stars
    if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
        ScrollTrigger.refresh();
    }

    // Init add memory button (dari dock)
    initAddMemoryButton();
}

function initAddMemoryButton() {
    let btn = document.querySelector("#add-star-btn");
    let modal = document.querySelector("#add-star-modal");

    if (!btn || !modal) {
        createAddMemoryUI();
        btn = document.querySelector("#add-star-btn");
        modal = document.querySelector("#add-star-modal");
    }

    const closeBtn = modal.querySelector(".modal-add__close");
    const form = modal.querySelector("#add-star-form");

    function openModal() {
        modal.classList.add("is-visible");
        document.body.style.overflow = "hidden";
    }

    function closeModal() {
        modal.classList.remove("is-visible");
        document.body.style.overflow = "";
        if (form) form.reset();
    }

    btn.addEventListener("click", openModal);
    closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();

            const title = form.querySelector("#star-title").value.trim();
            const date = form.querySelector("#star-date").value.trim();
            const starName = form.querySelector("#star-name").value.trim();
            const x = parseFloat(form.querySelector("#star-x").value) || 50;
            const y = parseFloat(form.querySelector("#star-y").value) || 50;
            const importance = form.querySelector("#star-importance").value;
            const quote = form.querySelector("#star-quote").value.trim();
            const story = form.querySelector("#star-story").value.trim();
            const color = form.querySelector("#star-color").value;

            if (!title || !story) {
                alert("Silakan isi judul dan cerita kenangan bintang!");
                return;
            }

            const submitBtn = form.querySelector(".modal-add__submit");
            const origText = submitBtn ? submitBtn.textContent : "";
            if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Menyimpan… ✨"; }

            const newMemory = {
                id: "star_" + Date.now(),
                title,
                date: date || "Tanggal Tidak Diketahui",
                starName: starName || null,
                x: Math.max(0, Math.min(100, x)),
                y: Math.max(0, Math.min(100, y)),
                importance,
                quote,
                story,
                fallbackColor: color,
            };

            try {
                await addMemory(newMemory);
                await createStars(); // re-render stars
                const memories = getAllMemoriesSync();
                connectStars(memories, []);
                closeModal();
            } catch (err) {
                console.warn("[AddStar] gagal:", err);
            }

            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origText; }
        });
    }
}

function createAddMemoryUI() {
    // Buat tombol di dock jika belum ada
    const dock = document.querySelector(".dock-items-wrapper");
    if (!dock) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dock-item dock-item--add";
    btn.id = "add-star-btn";
    btn.dataset.label = "Tambah Bintang";
    btn.innerHTML = `
        <span class="dock-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3L1 12h6a8 8 0 1 0 0-16h6z"/>
            </svg>
        </span>
        <span class="dock-item__tooltip">Tambah Bintang</span>
    `;
    dock.appendChild(btn);

    // Buat modal add memory
    const modalHtml = `
    <div class="modal-add" id="add-star-modal">
        <div class="modal-add__content">
            <button type="button" class="modal-add__close">&times;</button>
            <h3 class="modal-add__title">Tambah Bintang Kenangan ✨</h3>
            <p class="modal-add__subtitle">Letakkan bintang kenangan di langitAurora</p>
            <form id="add-star-form">
                <div class="modal-add__field">
                    <label for="star-title">Judul Kenangan</label>
                    <input type="text" id="star-title" placeholder="Contoh: Pertama Kali Bertemu" required>
                </div>
                <div class="modal-add__field">
                    <label for="star-date">Tanggal</label>
                    <input type="text" id="star-date" placeholder="Contoh: 13 Juli 2024">
                </div>
                <div class="modal-add__field">
                    <label for="star-name">Nama Bintang (Opsional)</label>
                    <input type="text" id="star-name" placeholder="Contoh: Castor (α Gem)">
                </div>
                <div class="modal-add__field">
                    <label for="star-x">Posisi X (0-100%)</label>
                    <input type="number" id="star-x" min="0" max="100" value="50" required>
                </div>
                <div class="modal-add__field">
                    <label for="star-y">Posisi Y (0-100%)</label>
                    <input type="number" id="star-y" min="0" max="100" value="50" required>
                </div>
                <div class="modal-add__field">
                    <label for="star-importance">Tingkat Keistimewaan</label>
                    <select id="star-importance">
                        <option value="normal">Normal</option>
                        <option value="special">Spesial (bintang lebih besar)</option>
                    </select>
                </div>
                <div class="modal-add__field">
                    <label for="star-quote">Kata Mutiha / Quote</label>
                    <input type="text" id="star-quote" placeholder="Contoh: Setiap cerita dimulai tak sengaja">
                </div>
                <div class="modal-add__field">
                    <label for="star-story">Cerita Kenangan</label>
                    <textarea id="star-story" rows="4" placeholder="Tuliskan cerita singkat momen berharga ini..." required></textarea>
                </div>
                <div class="modal-add__field">
                    <label for="star-color">Warna Bintang</label>
                    <input type="color" id="star-color" value="#FFE29A">
                </div>
                <button type="submit" class="modal-add__submit">Simpan Bintang 💫</button>
            </form>
        </div>
    </div>
    `;

    const temp = document.createElement("div");
    temp.innerHTML = modalHtml;
    document.body.appendChild(temp.firstElementChild);
}
