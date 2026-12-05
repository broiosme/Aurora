// =========================================
// CONSTELLATION — Garis antar bintang (dinamis)
// =========================================
export function connectStars(memories = [], connections = []) {

    const sky = document.querySelector(".sky");
    if (!sky) return;

    // Bersihkan SVG garis jika sudah ada sebelumnya
    const existingSvg = sky.querySelector(".constellation-lines");
    if (existingSvg) {
        existingSvg.remove();
    }

    if (connections.length === 0) return;

    const svg = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg"
    );

    svg.classList.add("constellation-lines");
    sky.appendChild(svg);

    const lines = [];

    connections.forEach((conn) => {
        const line = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "line"
        );

        line.dataset.fromId = conn.fromId;
        line.dataset.toId = conn.toId;
        svg.appendChild(line);
        lines.push({ line, fromId: conn.fromId, toId: conn.toId });
    });

    // Map id -> memory object for quick lookup
    const memMap = {};
    memories.forEach(m => { memMap[m.id] = m; });

    function updateLines() {
        const w = sky.clientWidth;
        const h = sky.clientHeight;
        if (!w || !h) return;

        lines.forEach(({ line, fromId, toId }) => {
            const memA = memMap[fromId];
            const memB = memMap[toId];

            if (!memA || !memB || !memA.element || !memB.element) return;

            // Get center of star elements
            const rectA = memA.element.getBoundingClientRect();
            const rectB = memB.element.getBoundingClientRect();
            const skyRect = sky.getBoundingClientRect();

            const x1 = rectA.left + rectA.width / 2 - skyRect.left;
            const y1 = rectA.top + rectA.height / 2 - skyRect.top;
            const x2 = rectB.left + rectB.width / 2 - skyRect.left;
            const y2 = rectB.top + rectB.height / 2 - skyRect.top;

            line.setAttribute("x1", x1);
            line.setAttribute("y1", y1);
            line.setAttribute("x2", x2);
            line.setAttribute("y2", y2);
        });
    }

    // Interaktivitas hover
    memories.forEach((mem) => {
        const star = mem.element;
        if (!star) return;

        star.addEventListener("mouseenter", () => {
            lines.forEach(({ line, fromId, toId }) => {
                if (fromId === mem.id || toId === mem.id) {
                    line.classList.add("line-active");
                }
            });
        });

        star.addEventListener("mouseleave", () => {
            lines.forEach(({ line }) => line.classList.remove("line-active"));
        });
    });

    // Initial updates
    updateLines();
    setTimeout(updateLines, 200);

    window.addEventListener("resize", updateLines, { passive: true });
}
