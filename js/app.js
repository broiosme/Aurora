import "./stars.js";
import "./aurora.js";
import "./moon.js";
import "./opening.js";
import "./hero.js";

import "./parallax.js";
import "./cursor-light.js";

import { createStars } from "./ui/stars.js";
import { connectStars } from "./ui/constellation.js";
import { initScrollAnimations } from "./scroll.js";
import { initAudio } from "./audio.js";
import { initLetter } from "./letter.js";
import { initGallery } from "./gallery.js";
import { initJourneySection } from "./sections/journey.js";
import { initBucketListSection } from "./sections/bucketList.js";
import { initSecretVault } from "./sections/vault.js";
import { initFloatingDock } from "./ui/dock.js";
import { initAddMemoryModal } from "./sections/addMemory.js";
import { initMemoriesSection } from "./sections/memories.js";
import { initThemeToggle } from "./theme-toggle.js";
import { logout, requireAuthOrRedirect } from "./lib/auth.js";
import { migrateLocalToSupabaseIfNeeded } from "./lib/migrateLocalToSupabase.js";
import "./cursor.js";

console.clear();

console.log("✨ Aurora — Our Cosmic Sanctuary (Mazyyatul & You)");

// Toggle tema (dipakai oleh tombol Mode Pantai di More menu)
function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute("data-theme") || "dark";
    const next = current === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    localStorage.setItem("aurora-theme", next);
    window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: next } }));
}

// Initialize after DOM is ready and all elements exist
document.addEventListener("DOMContentLoaded", async () => {
    const session = await requireAuthOrRedirect();
    if (!session) return;
    // Migrasi LS -> Supabase (sekali jalan, tidak blocking)
    migrateLocalToSupabaseIfNeeded().catch(()=>{});
    initThemeToggle();
    initAudio();
    createStars();
    connectStars();

    initLetter();
    initGallery();
    await initJourneySection();
    await initBucketListSection();
    initSecretVault();
    initFloatingDock();
    initAddMemoryModal();
    await initMemoriesSection();

    // More Menu Overlay
    const moreBtn = document.getElementById("dock-more-btn");
    const moreOverlay = document.getElementById("dock-more-overlay");
    const moreClose = document.getElementById("dock-more-close");

    if (moreBtn && moreOverlay) {
        moreBtn.addEventListener("click", () => {
            moreOverlay.classList.add("is-visible");
        });
    }

    if (moreClose && moreOverlay) {
        moreClose.addEventListener("click", () => {
            moreOverlay.classList.remove("is-visible");
        });
    }

    if (moreOverlay) {
        moreOverlay.addEventListener("click", (e) => {
            if (e.target === moreOverlay) {
                moreOverlay.classList.remove("is-visible");
            }
        });
    }

    // Desktop logout button
    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            logout();
        });
    }

    // More menu: Tambah Bintang
    const moreAddStar = document.getElementById("more-add-star-btn");
    if (moreAddStar) {
        moreAddStar.addEventListener("click", () => {
            moreOverlay.classList.remove("is-visible");
            const starBtn = document.getElementById("add-star-btn");
            if (starBtn) starBtn.click();
        });
    }

    // More menu: Keluar
    const moreLogout = document.getElementById("more-logout-btn");
    if (moreLogout) {
        moreLogout.addEventListener("click", () => {
            moreOverlay.classList.remove("is-visible");
            logout();
        });
    }

    // More menu: Mode Pantai
    const moreTheme = document.getElementById("more-theme-toggle");
    if (moreTheme) {
        moreTheme.addEventListener("click", () => {
            moreOverlay.classList.remove("is-visible");
            toggleTheme();
        });
    }

    // Scroll-triggered animations for constellation & stars
    // Must run AFTER stars are created so GSAP can find the elements
    initScrollAnimations();

    // Refresh ScrollTrigger to detect newly created elements
    if (typeof ScrollTrigger !== "undefined") {
        ScrollTrigger.refresh();
    }
});