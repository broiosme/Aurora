import { renderJourneyTimeline } from "./journey.js";
import { createJourneyMilestone } from "../data/journeyData.js";
import { resizeAndUploadImage } from "../lib/storage.js";
import { getOwnerId } from "../lib/auth.js";
import { supabase } from "../lib/supabaseClient.js";

const CUSTOM_MEMORIES_KEY = "aurora_custom_memories";

export function initAddMemoryModal() {
    const triggerBtn = document.querySelector("#add-memory-btn");
    const modal = document.querySelector("#add-memory-modal");
    if (!modal) return;

    const closeBtn = modal.querySelector(".modal-add__close");
    const form = modal.querySelector("#add-memory-form");
    const imageInput = modal.querySelector("#memory-image");
    const previewWrap = modal.querySelector("#memory-image-preview-wrap");
    const previewImg = modal.querySelector("#memory-image-preview");
    const removeImgBtn = modal.querySelector("#remove-image-btn");

    let currentFile = null;
    let currentImageDataUrl = "";

    function resetImagePreview() {
        currentFile = null;
        currentImageDataUrl = "";
        if (imageInput) imageInput.value = "";
        if (previewImg) previewImg.src = "";
        if (previewWrap) previewWrap.style.display = "none";
    }

    if (imageInput) {
        imageInput.addEventListener("change", (e) => {
            const file = e.target.files && e.target.files[0];
            if (file) {
                currentFile = file;
                const reader = new FileReader();
                reader.onload = (event) => {
                    currentImageDataUrl = event.target.result;
                    if (previewImg) previewImg.src = currentImageDataUrl;
                    if (previewWrap) previewWrap.style.display = "block";
                };
                reader.readAsDataURL(file);
            }
        });
    }

    if (removeImgBtn) {
        removeImgBtn.addEventListener("click", resetImagePreview);
    }

    function openModal(e) {
        if (e) e.preventDefault();
        modal.classList.add("is-visible");
        document.body.style.overflow = "hidden";
    }

    function closeModal() {
        modal.classList.remove("is-visible");
        document.body.style.overflow = "";
        if (form) form.reset();
        resetImagePreview();
    }

    if (triggerBtn) {
        triggerBtn.addEventListener("click", openModal);
    }

    if (closeBtn) {
        closeBtn.addEventListener("click", closeModal);
    }

    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const title = form.querySelector("#memory-title").value.trim();
            const date = form.querySelector("#memory-date").value.trim();
            const tag = form.querySelector("#memory-tag").value.trim() || "Kenangan Baru";
            const story = form.querySelector("#memory-story").value.trim();
            const icon = form.querySelector("#memory-icon").value || "💖";

            if (!title || !story) {
                alert("Silakan isi judul dan cerita kenangan!");
                return;
            }

            const submitBtn = form.querySelector(".modal-add__submit");
            const origText = submitBtn ? submitBtn.textContent : "";
            if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Menyimpan… ✨"; }

            let imageUrl = currentImageDataUrl || "assets/images/memory1.png";

            // Jika ada file, upload ke Supabase Storage (resize 800px)
            if (currentFile) {
                try {
                    const ownerId = await getOwnerId();
                    imageUrl = await resizeAndUploadImage(currentFile, ownerId);
                } catch (err) {
                    console.warn("[AddMemory] Upload gagal, pakai dataURL fallback:", err);
                    // tetap pakai dataURL (fallback) — tapi akan coba simpan, walau mungkin besar
                }
            }

            const newMemory = {
                id: "custom_" + Date.now(),
                title,
                date: date || "Momen Baru",
                subtitle: tag,
                tag,
                icon,
                color: "#FF5EA8",
                image: imageUrl,
                image_url: imageUrl,
                description: story
            };

            try {
                await createJourneyMilestone(newMemory);
            } catch (err) {
                console.warn("[AddMemory] createJourneyMilestone gagal, fallback LS:", err);
                saveCustomMemoryFallback(newMemory);
            }

            await renderJourneyTimeline();
            closeModal();
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origText; }

            setTimeout(() => {
                const container = document.querySelector("#journey .journey-timeline");
                const newCard = container ? container.lastElementChild : null;
                if (newCard) {
                    if (window.lenis) {
                        window.lenis.scrollTo(newCard, { offset: -50, duration: 1.2 });
                    } else {
                        newCard.scrollIntoView({ behavior: "smooth" });
                    }
                }
            }, 300);

            alert("✨ Kenangan indah baru berhasil disimpan di perjalanan kalian!");
        });
    }
}

function getStoredCustomMemories() {
    try {
        const stored = localStorage.getItem(CUSTOM_MEMORIES_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch (e) {
        return [];
    }
}

function saveCustomMemoryFallback(item) {
    const list = getStoredCustomMemories();
    list.push(item);
    try {
        localStorage.setItem(CUSTOM_MEMORIES_KEY, JSON.stringify(list));
    } catch (e) {
        console.warn("Could not save custom memory", e);
    }
}
