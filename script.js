const changingText = document.getElementById("changing-text");
const themeToggle = document.getElementById("theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');
const sections = [...document.querySelectorAll("main > section")];
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const desktopMedia = window.matchMedia("(min-width: 1024px)");
const savedTheme = document.documentElement.dataset.theme || "light";

themeToggle.setAttribute("aria-pressed", String(savedTheme === "dark"));
themeToggle.setAttribute("aria-label", `Switch to ${savedTheme === "dark" ? "light" : "dark"} mode`);
themeToggle.querySelector(".theme-toggle-label").textContent = savedTheme === "dark" ? "LIGHT" : "DARK";
themeColor.content = savedTheme === "dark" ? "#111111" : "#f3f3ef";

// Keep section anchors stationary. Stagger only items entering the same frame.
if (!prefersReducedMotion.matches && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
        let order = 0;
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const item = entry.target;
            item.style.setProperty("--reveal-delay", Math.min(order++, 3) * 45 + "ms");
            item.classList.add("is-visible");
            observer.unobserve(item);
        }
    }, { rootMargin: "0px 0px 12px" });

    document.querySelectorAll(
        ".section-heading, .about > p, .section-grid > .card, #pc-specs .specs-divider, #pc-specs .peripherals-title"
    ).forEach((item) => {
        item.classList.add("reveal");
        observer.observe(item);
    });
}

themeToggle.addEventListener("click", () => {
    const isDark = document.documentElement.dataset.theme !== "dark";
    const theme = isDark ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("bedanta-theme", theme);
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
    themeToggle.querySelector(".theme-toggle-label").textContent = isDark ? "LIGHT" : "DARK";
    themeColor.content = isDark ? "#111111" : "#f3f3ef";
});

const texts = [
    "Electrical Engineering Student",
    "Really Good Video Gamer",
    "Building Weird Internet Things"
];

// Stack the phrases in one grid cell so the widest wrap reserves its space.
const phrases = texts.map((text, i) => {
    const span = document.createElement("span");
    span.textContent = text;
    span.setAttribute("aria-hidden", String(i !== 0));
    return span;
});
changingText.replaceChildren(...phrases);
let textIndex = 0;
let textTimer;
let heroVisible = true;
const syncPhrases = () => {
    clearInterval(textTimer);
    if (!heroVisible || document.hidden || prefersReducedMotion.matches) return;
    textTimer = setInterval(() => {
        phrases[textIndex].setAttribute("aria-hidden", "true");
        textIndex = (textIndex + 1) % phrases.length;
        phrases[textIndex].setAttribute("aria-hidden", "false");
    }, 3300);
};
if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
        heroVisible = entry.isIntersecting;
        syncPhrases();
    }).observe(changingText);
}
document.addEventListener("visibilitychange", syncPhrases);
prefersReducedMotion.addEventListener("change", syncPhrases);
syncPhrases();

/* =========================================================
   Helpers
   ========================================================= */
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
};
const cubicBezierPoint = (p0, p1, p2, p3, t) => {
    const u = 1 - t;
    return (
        u * u * u * p0 +
        3 * u * u * t * p1 +
        3 * u * t * t * p2 +
        t * t * t * p3
    );
};

/* =========================================================
   Desktop Artcraft Tick Ruler & Per-Character Morphing TOC
   ========================================================= */
const rulerEl = document.getElementById("artcraft-ruler");
const rulerTrack = document.getElementById("ruler-track");
const rulerLens = document.getElementById("ruler-lens");
const rulerCursor = document.getElementById("ruler-cursor");
const rulerIndicator = document.getElementById("ruler-indicator");
const rulerDigitsEl = document.getElementById("ruler-digits");
const tocEl = document.getElementById("artcraft-toc");
const tocLinks = [...document.querySelectorAll(".artcraft-toc-link")];

/* =========================================================
   Mobile / Tablet HUD Dock & Section Drawer
   ========================================================= */
const mobileNavEl = document.getElementById("mobile-nav");
const mobileDrawerEl = document.getElementById("mobile-nav-drawer");
const mobileToggleBtn = document.getElementById("mobile-nav-toggle");
const mobileCurrentBtn = document.getElementById("mobile-nav-current");
const mobileCurrentIdxEl = document.getElementById("mobile-current-index");
const mobileCurrentNameEl = document.getElementById("mobile-current-name");
const mobilePercentEl = document.getElementById("mobile-percent");
const mobileDrawerPercent = document.getElementById("mobile-drawer-percent");
const mobileDockFill = document.getElementById("mobile-dock-progress-fill");
const mobileScrubStrip = document.getElementById("mobile-scrub-strip");
const mobileScrubFill = document.getElementById("mobile-scrub-fill");
const mobileScrubThumb = document.getElementById("mobile-scrub-thumb");
const mobileLinks = [...document.querySelectorAll(".mobile-nav-list a")];

// Build 101 tick rows (0..100, major every 5)
const tickRows = [];
for (let i = 0; i <= 100; i++) {
    const row = document.createElement("div");
    const isMajor = i % 5 === 0;
    row.className = isMajor ? "ruler-tick is-major" : "ruler-tick";

    if (isMajor) {
        const label = document.createElement("span");
        label.className = "ruler-tick-label";
        label.textContent = String(i);
        row.appendChild(label);
    }

    const line = document.createElement("span");
    line.className = "ruler-tick-line";
    row.appendChild(line);

    rulerTrack.appendChild(row);
    tickRows.push({ el: row, ratio: i / 100 });
}

// Build 3-digit slot-machine odometer columns
const digitColumns = [];
for (let d = 0; d < 3; d++) {
    const col = document.createElement("span");
    col.className = "ruler-digit-col";
    for (let n = 0; n <= 9; n++) {
        const num = document.createElement("span");
        num.textContent = String(n);
        col.appendChild(num);
    }
    rulerDigitsEl.appendChild(col);
    digitColumns.push(col);
}

// Build per-character spans for each desktop TOC item
const measurer = document.createElement("span");
measurer.className = "artcraft-toc-char";
measurer.style.visibility = "hidden";
measurer.style.left = "-9999px";
measurer.style.top = "-9999px";
document.body.appendChild(measurer);

const tocItems = tocLinks.map((link, index) => {
    const label = (link.dataset.sectionName || link.textContent || "").trim().toUpperCase();
    const chars = [...label].map((ch) => {
        const span = document.createElement("span");
        span.className = "artcraft-toc-char";
        span.setAttribute("aria-hidden", "true");
        span.textContent = ch;
        tocEl.appendChild(span);
        return {
            el: span,
            ch,
            midX: 0,
            width: 0
        };
    });

    return {
        index,
        id: link.hash.slice(1),
        label,
        link,
        chars,
        totalWidth: 0,
        charHeight: 42,
        hoverMix: 0,
        isHovered: false
    };
});

const TOP_PAD = 60;
const BOT_PAD = 18;
const TOC_TOP_BASE = 46;
const TOC_ROW_GAP = 24;
const TOC_ACTIVE_GAP = 28;
const DOCK_SCALE = 20 / 42;
const RAIL_SCALE = 21 / 42;

let vw = window.innerWidth;
let vh = window.innerHeight;
let docH = document.documentElement.scrollHeight;
let maxScroll = Math.max(1, docH - vh);
let sectionOffsets = [];
let anchorY = [];
let mapTocY = [];
let activeSectionId = null;
let lastPctInt = -1;

let isRulerHovering = false;
let isDragging = false;
let isMobileScrubbing = false;
let isMobileDrawerOpen = false;
let pointerY = 0;
let hoverMix = 0;
let indicatorMix = 0;
let cursorMix = 0;
let rafId = 0;
let lastFrameTime = 0;
let layoutDirty = true;

const setMobileDrawerOpen = (open) => {
    if (isMobileDrawerOpen === open) return;
    if (!open && mobileDrawerEl?.contains(document.activeElement)) {
        mobileToggleBtn.focus({ preventScroll: true });
    }
    isMobileDrawerOpen = open;
    mobileDrawerEl?.toggleAttribute("inert", !open);
    if (!mobileNavEl) {
        return;
    }
    mobileNavEl.dataset.open = open ? "true" : "false";
    mobileDrawerEl?.setAttribute("aria-hidden", String(!open));
    mobileToggleBtn?.setAttribute("aria-expanded", String(open));
    mobileCurrentBtn?.setAttribute("aria-expanded", String(open));
};

const measureCharWidths = () => {
    tocItems.forEach((item) => {
        measurer.textContent = item.label;
        const textNode = measurer.firstChild;
        if (!textNode) {
            item.totalWidth = 0;
            return;
        }

        const totalRect = measurer.getBoundingClientRect();
        item.totalWidth = totalRect.width;
        item.charHeight = totalRect.height || 42;

        const range = document.createRange();
        item.chars.forEach((c, idx) => {
            range.setStart(textNode, idx);
            range.setEnd(textNode, idx + 1);
            const rect = range.getBoundingClientRect();
            const relLeft = rect.left - totalRect.left;
            c.width = rect.width;
            c.midX = relLeft + rect.width * 0.5;
        });
    });
};

const measureLayout = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    docH = document.documentElement.scrollHeight;
    maxScroll = Math.max(1, docH - vh);
    sectionOffsets = sections.map((sec) => sec.getBoundingClientRect().top + window.scrollY);

    // Compute monotonically increasing scroll anchors so every section activates cleanly
    const count = sections.length;
    anchorY = new Array(count).fill(0);
    if (count > 1) {
        anchorY[0] = 0;
        anchorY[count - 1] = clamp(sectionOffsets[count - 1] - 120, 0, maxScroll);
        for (let i = count - 2; i >= 1; i--) {
            const ideal = Math.max(0, sectionOffsets[i] - 96);
            anchorY[i] = Math.min(ideal, Math.max(0, anchorY[i + 1] - 160));
        }
    }

    // Proportional Y positions for scrollbar-hover minimap TOC
    const mapSpan = Math.max(1, vh - TOP_PAD - BOT_PAD);
    mapTocY = sectionOffsets.map((offset, idx) => {
        if (idx === 0) return TOP_PAD;
        return TOP_PAD + clamp(offset / Math.max(1, docH), 0, 1) * mapSpan;
    });
    const minGap = 22;
    for (let i = 1; i < mapTocY.length; i++) {
        if (mapTocY[i] < mapTocY[i - 1] + minGap) {
            mapTocY[i] = mapTocY[i - 1] + minGap;
        }
    }
    const maxMapY = vh - BOT_PAD;
    if (mapTocY.length && mapTocY[mapTocY.length - 1] > maxMapY) {
        const overflow = mapTocY[mapTocY.length - 1] - maxMapY;
        mapTocY[mapTocY.length - 1] = maxMapY;
        for (let i = mapTocY.length - 2; i >= 0; i--) {
            if (mapTocY[i] > mapTocY[i + 1] - minGap) {
                mapTocY[i] = Math.max(TOP_PAD, mapTocY[i + 1] - minGap);
            } else {
                mapTocY[i] = Math.max(TOP_PAD, mapTocY[i] - overflow * 0.25);
            }
        }
    }

    measureCharWidths();
    layoutDirty = false;
};

const setActiveSection = (sectionId) => {
    if (sectionId === activeSectionId) {
        return;
    }
    activeSectionId = sectionId;

    tocLinks.forEach((link) => {
        if (link.hash === `#${sectionId}`) {
            link.setAttribute("aria-current", "location");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    const activeMobile = mobileLinks.find((link) => link.hash === `#${sectionId}`);
    mobileLinks.forEach((link) => {
        if (link === activeMobile) {
            link.setAttribute("aria-current", "location");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    if (activeMobile) {
        if (mobileCurrentIdxEl) {
            mobileCurrentIdxEl.textContent = activeMobile.dataset.index || "00";
        }
        if (mobileCurrentNameEl) {
            mobileCurrentNameEl.textContent = activeMobile.dataset.sectionName || "";
        }
    }
};

const updateOdometer = (pctInt) => {
    if (pctInt === lastPctInt) {
        return;
    }
    lastPctInt = pctInt;
    const d0 = Math.floor(pctInt / 100);
    const d1 = Math.floor((pctInt % 100) / 10);
    const d2 = pctInt % 10;
    digitColumns[0].style.transform = `translateY(-${d0}em)`;
    digitColumns[1].style.transform = `translateY(-${d1}em)`;
    digitColumns[2].style.transform = `translateY(-${d2}em)`;
    rulerEl.setAttribute("aria-valuenow", String(pctInt));
};

const updateMobileNav = (scrollY, progress) => {
    if (!prefersReducedMotion.matches) {
        document.documentElement.style.setProperty(
            "--background-parallax-y",
            `${scrollY * -0.04}px`
        );
    } else {
        document.documentElement.style.removeProperty("--background-parallax-y");
    }

    const percent = String(Math.round(progress * 100)).padStart(3, "0") + "%";
    mobileDockFill.style.transform = `scaleX(${progress})`;
    if (mobilePercentEl.textContent !== percent) {
        mobilePercentEl.textContent = percent;
        mobileDrawerPercent.textContent = percent;
        mobileScrubStrip.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    }
    mobileScrubFill.style.transform = `scaleX(${progress})`;
    mobileScrubThumb.style.left = `${progress * 100}%`;
    mobileScrubThumb.style.transform = `translateX(-${progress * 100}%)`;

    const activationLine = scrollY + 32;
    let activeIndex = 0;
    while (activeIndex < sectionOffsets.length - 1 && activationLine >= sectionOffsets[activeIndex + 1]) {
        activeIndex++;
    }
    if (scrollY + vh >= docH - 2) {
        activeIndex = sections.length - 1;
    }

    if (sections[activeIndex]) {
        setActiveSection(sections[activeIndex].id);
    }
};

let lastTickSpan;
const renderDesktopNav = (scrollY, progress) => {
    document.documentElement.style.removeProperty("--background-parallax-y");

    const mapSpan = Math.max(1, vh - TOP_PAD - BOT_PAD);
    const normalSpan = Math.max(1, docH - TOP_PAD - BOT_PAD);
    const reduced = prefersReducedMotion.matches;

    // All 101 ticks move together while scrolling. Only re-space them as the ruler morphs.
    const span = lerp(normalSpan, mapSpan, hoverMix);
    if (span !== lastTickSpan) {
        for (const tick of tickRows) {
            tick.el.style.transform = `translateY(${(TOP_PAD + tick.ratio * span).toFixed(2)}px)`;
        }
        lastTickSpan = span;
    }
    rulerTrack.style.transform = `translate3d(0, ${-scrollY * (1 - hoverMix)}px, 0)`;

    // 2. Viewport lens box (visible in scrollbar hover mode)
    const lensH = Math.max(14, (vh / Math.max(1, docH)) * mapSpan);
    const lensY = TOP_PAD + (scrollY / Math.max(1, docH)) * mapSpan;
    rulerLens.style.height = `${lensH.toFixed(2)}px`;
    rulerLens.style.transform = `translate3d(0, ${lensY.toFixed(2)}px, 0)`;
    rulerLens.style.opacity = String(hoverMix);

    // 3. Hover cursor hairline
    rulerCursor.style.transform = `translate3d(0, ${pointerY.toFixed(2)}px, 0)`;
    rulerCursor.style.opacity = String(cursorMix);

    // 4. Active blue progress indicator + odometer percentage
    const indicatorY = TOP_PAD + progress * mapSpan;
    rulerIndicator.style.transform = `translate3d(0, ${indicatorY.toFixed(2)}px, 0)`;
    rulerIndicator.style.opacity = String(indicatorMix);
    updateOdometer(Math.round(progress * 100));

    // 5. Compute section transition progress u[i] and docking fraction dockFrac[i]
    const count = tocItems.length;
    const u = new Array(count).fill(0);
    const dockFrac = new Array(count).fill(0);

    if (count > 0) {
        const introSpan = Math.max(120, Math.min(340, (anchorY[1] || 400) * 0.48));
        u[0] = clamp(scrollY / introSpan, 0, 1);
    }

    for (let i = 1; i < count; i++) {
        const prevAnchor = anchorY[i - 1];
        const span = Math.max(1, anchorY[i] - prevAnchor);
        const seg = clamp((scrollY - prevAnchor) / span, 0, 1);
        const peelStart = i === 1 ? 0.12 : 0.25;
        u[i] = clamp((seg - peelStart) / (1 - peelStart), 0, 1);
    }

    // Shrink & dock section i BEFORE section i+1's leading letters exit the vertical rail (at u ~ 0.51)
    for (let i = 1; i < count - 1; i++) {
        dockFrac[i] = smoothstep(clamp((u[i + 1] - 0.38) / 0.34, 0, 1));
    }

    // Determine active section for aria-current
    let activeIndex = 0;
    for (let i = 1; i < count; i++) {
        if (scrollY >= anchorY[i] - 24) {
            activeIndex = i;
        }
    }
    if (scrollY + vh >= docH - 2) {
        activeIndex = count - 1;
    }
    if (sections[activeIndex]) {
        setActiveSection(sections[activeIndex].id);
    }

    // 6. Position every character of every TOC item
    const rightAnchor = vw - 58;
    const railX = vw - 28;
    const bottomBaseY = vh - 32;

    for (let i = 0; i < count; i++) {
        const item = tocItems[i];
        const W = item.totalWidth;
        const bottomY = bottomBaseY - (count - 1 - i) * TOC_ROW_GAP;
        const pastY = TOC_TOP_BASE + i * TOC_ROW_GAP;
        const activeY = pastY + TOC_ACTIVE_GAP;
        const ui = u[i];

        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        const targetMapY = mapTocY[i] ?? pastY;
        const staggerSpan = reduced ? 0 : 0.34;
        const railCenterY = lerp(
            bottomY - 68 - (RAIL_SCALE * W) * 0.5,
            (i === 0 ? pastY : activeY) + 76 + (RAIL_SCALE * W) * 0.5,
            clamp((ui - 0.12) / 0.76, 0, 1)
        );

        for (let cIdx = 0; cIdx < item.chars.length; cIdx++) {
            const c = item.chars[cIdx];
            const distRight = W - c.midX;
            const dockX = rightAnchor - DOCK_SCALE * distRight;
            const activeX = rightAnchor - distRight;

            let nx = dockX;
            let ny = bottomY;
            let nAngle = 0;
            let nScale = DOCK_SCALE;
            let nMix = 0.35;

            if (reduced) {
                if (i === 0) {
                    const docked = ui >= 0.5;
                    nx = dockX;
                    ny = docked ? pastY : bottomY;
                    nScale = DOCK_SCALE;
                    nMix = docked ? 0.35 : 0.95;
                } else if (ui >= 0.85) {
                    const df = dockFrac[i] >= 0.5 ? 1 : 0;
                    nx = lerp(activeX, dockX, df);
                    ny = lerp(activeY, pastY, df);
                    nScale = lerp(1, DOCK_SCALE, df);
                    nMix = lerp(1, 0.35, df);
                }
            } else if (i === 0) {
                if (ui <= 0) {
                    nx = dockX;
                    ny = bottomY;
                    nAngle = 0;
                    nScale = DOCK_SCALE;
                    nMix = 0.95;
                } else if (ui >= 1) {
                    nx = dockX;
                    ny = pastY;
                    nAngle = 0;
                    nScale = DOCK_SCALE;
                    nMix = 0.35;
                } else {
                    const revNorm = distRight / Math.max(1, W);
                    const uc = clamp((ui - revNorm * staggerSpan) / (1 - staggerSpan), 0, 1);
                    const yRail = railCenterY + RAIL_SCALE * (W * 0.5 - c.midX);

                    if (uc < 0.22) {
                        const t = smoothstep(uc / 0.22);
                        nx = cubicBezierPoint(dockX, lerp(dockX, railX, 0.75), railX, railX, t);
                        ny = cubicBezierPoint(bottomY, bottomY, lerp(bottomY, yRail, 0.25), yRail, t);
                        nAngle = lerp(0, -90, t);
                        nScale = lerp(DOCK_SCALE, RAIL_SCALE, t);
                        nMix = lerp(0.95, 0.55, t);
                    } else if (uc <= 0.78) {
                        nx = railX;
                        ny = yRail;
                        nAngle = -90;
                        nScale = RAIL_SCALE;
                        nMix = 0.5;
                    } else {
                        const t = smoothstep((uc - 0.78) / 0.22);
                        nx = cubicBezierPoint(railX, railX, lerp(railX, dockX, 0.25), dockX, t);
                        ny = cubicBezierPoint(yRail, lerp(yRail, pastY, 0.75), pastY, pastY, t);
                        nAngle = lerp(-90, 0, t);
                        nScale = lerp(RAIL_SCALE, DOCK_SCALE, t);
                        nMix = lerp(0.5, 0.35, t);
                    }
                }
            } else {
                if (ui <= 0) {
                    nx = dockX;
                    ny = bottomY;
                    nAngle = 0;
                    nScale = DOCK_SCALE;
                    nMix = 0.35;
                } else if (ui < 1) {
                    const revNorm = distRight / Math.max(1, W);
                    const uc = clamp((ui - revNorm * staggerSpan) / (1 - staggerSpan), 0, 1);
                    const yRail = railCenterY + RAIL_SCALE * (W * 0.5 - c.midX);

                    if (uc < 0.22) {
                        const t = smoothstep(uc / 0.22);
                        nx = cubicBezierPoint(dockX, lerp(dockX, railX, 0.75), railX, railX, t);
                        ny = cubicBezierPoint(bottomY, bottomY, lerp(bottomY, yRail, 0.25), yRail, t);
                        nAngle = lerp(0, -90, t);
                        nScale = lerp(DOCK_SCALE, RAIL_SCALE, t);
                        nMix = lerp(0.35, 0.48, t);
                    } else if (uc <= 0.78) {
                        nx = railX;
                        ny = yRail;
                        nAngle = -90;
                        nScale = RAIL_SCALE;
                        nMix = 0.48;
                    } else {
                        const t = smoothstep((uc - 0.78) / 0.22);
                        nx = cubicBezierPoint(railX, railX, lerp(railX, activeX, 0.25), activeX, t);
                        ny = cubicBezierPoint(yRail, lerp(yRail, activeY, 0.75), activeY, activeY, t);
                        nAngle = lerp(-90, 0, t);
                        nScale = lerp(RAIL_SCALE, 1, t);
                        nMix = lerp(0.48, 1, t);
                    }
                } else {
                    const df = dockFrac[i];
                    nx = lerp(activeX, dockX, df);
                    ny = lerp(activeY, pastY, df);
                    nAngle = 0;
                    nScale = lerp(1, DOCK_SCALE, df);
                    nMix = lerp(1, 0.35, df);
                }
            }

            // Blend with scrollbar-hover proportional minimap pose
            const mx = dockX;
            const my = targetMapY;
            const mMix = i === activeIndex ? 1 : 0.72;

            const x = lerp(nx, mx, hoverMix);
            const y = lerp(ny, my, hoverMix);
            const angle = lerp(nAngle, 0, hoverMix);
            const scale = lerp(nScale, DOCK_SCALE, hoverMix);
            const mix = clamp(Math.max(lerp(nMix, mMix, hoverMix), item.hoverMix), 0.35, 1);

            c.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
            c.el.style.color = `color-mix(in srgb, var(--ink) ${(mix * 100).toFixed(1)}%, var(--paper))`;

            const halfW = (c.width * scale) * 0.5;
            const halfH = (item.charHeight * scale) * 0.5;
            minX = Math.min(minX, x - halfW);
            maxX = Math.max(maxX, x + halfW);
            minY = Math.min(minY, y - halfH);
            maxY = Math.max(maxY, y + halfH);
        }

        // Update accessible hitbox <a> (keep clear of the 60px right-edge scrollbar)
        const inRail = ui > 0.15 && ui < 0.85 && hoverMix < 0.3;
        const clampedMaxX = Math.min(maxX + 6, vw - 60);
        const padMinX = minX - 6;
        const padMinY = minY - 4;
        const padMaxY = maxY + 4;

        if (inRail || clampedMaxX <= padMinX) {
            item.link.style.pointerEvents = "none";
            item.link.style.width = "0px";
            item.link.style.height = "0px";
        } else {
            item.link.style.pointerEvents = "auto";
            item.link.style.transform = `translate3d(${padMinX.toFixed(2)}px, ${padMinY.toFixed(2)}px, 0)`;
            item.link.style.width = `${(clampedMaxX - padMinX).toFixed(2)}px`;
            item.link.style.height = `${(padMaxY - padMinY).toFixed(2)}px`;
        }
    }
};

const tickFrame = (now) => {
    rafId = 0;
    const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 0.016;
    lastFrameTime = now;

    if (layoutDirty) {
        measureLayout();
    }

    const scrollY = window.scrollY;
    const progress = clamp(scrollY / Math.max(1, maxScroll), 0, 1);

    if (!desktopMedia.matches) {
        updateMobileNav(scrollY, progress);
        lastFrameTime = 0;
        return;
    }

    setMobileDrawerOpen(false);

    const targetHover = isRulerHovering || isDragging ? 1 : 0;
    const targetIndicator = scrollY > 4 || isRulerHovering || isDragging ? 1 : 0;
    const targetCursor = isRulerHovering || isDragging ? 1 : 0;

    let needsMoreFrames = false;
    const stepLerp = (current, target, speed) => {
        if (prefersReducedMotion.matches || Math.abs(target - current) < 0.002) {
            return target;
        }
        needsMoreFrames = true;
        return lerp(current, target, 1 - Math.exp(-speed * dt));
    };

    hoverMix = stepLerp(hoverMix, targetHover, 12);
    indicatorMix = stepLerp(indicatorMix, targetIndicator, 10);
    cursorMix = stepLerp(cursorMix, targetCursor, 16);

    for (let i = 0; i < tocItems.length; i++) {
        const item = tocItems[i];
        const targetLinkHover = item.isHovered ? 1 : 0;
        item.hoverMix = stepLerp(item.hoverMix, targetLinkHover, 14);
    }

    renderDesktopNav(scrollY, progress);

    if (needsMoreFrames) {
        rafId = window.requestAnimationFrame(tickFrame);
    } else {
        lastFrameTime = 0;
    }
};

const requestRender = (remeasure = false) => {
    layoutDirty = layoutDirty || remeasure;
    if (!rafId) {
        rafId = window.requestAnimationFrame(tickFrame);
    }
};

// Desktop scrollbar pointer & drag scrubbing
const scrubToClientY = (clientY) => {
    const mapSpan = Math.max(1, vh - TOP_PAD - BOT_PAD);
    const ratio = clamp((clientY - TOP_PAD) / mapSpan, 0, 1);
    window.scrollTo({ top: ratio * maxScroll, behavior: "instant" });
};

rulerEl.addEventListener("pointerenter", (event) => {
    isRulerHovering = true;
    pointerY = clamp(event.clientY, TOP_PAD, vh - BOT_PAD);
    requestRender();
});

rulerEl.addEventListener("pointermove", (event) => {
    pointerY = clamp(event.clientY, TOP_PAD, vh - BOT_PAD);
    if (isDragging) {
        scrubToClientY(event.clientY);
    }
    requestRender();
});

rulerEl.addEventListener("pointerleave", () => {
    if (!isDragging) {
        isRulerHovering = false;
        requestRender();
    }
});

rulerEl.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
        return;
    }
    isDragging = true;
    isRulerHovering = true;
    pointerY = clamp(event.clientY, TOP_PAD, vh - BOT_PAD);
    rulerEl.setPointerCapture(event.pointerId);
    scrubToClientY(event.clientY);
    requestRender();
});

const endDrag = (event) => {
    if (!isDragging) {
        return;
    }
    isDragging = false;
    if (rulerEl.hasPointerCapture(event.pointerId)) {
        rulerEl.releasePointerCapture(event.pointerId);
    }
    const rect = rulerEl.getBoundingClientRect();
    isRulerHovering =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
    requestRender();
};

rulerEl.addEventListener("pointerup", endDrag);
rulerEl.addEventListener("pointercancel", endDrag);

rulerEl.addEventListener("keydown", (event) => {
    const step = vh * 0.12;
    let target = null;
    if (event.key === "ArrowDown") target = window.scrollY + step;
    else if (event.key === "ArrowUp") target = window.scrollY - step;
    else if (event.key === "PageDown") target = window.scrollY + vh * 0.85;
    else if (event.key === "PageUp") target = window.scrollY - vh * 0.85;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = maxScroll;

    if (target !== null) {
        event.preventDefault();
        window.scrollTo({
            top: clamp(target, 0, maxScroll),
            behavior: prefersReducedMotion.matches ? "auto" : "smooth"
        });
    }
});

// Desktop TOC link hover & smooth jump click
const jumpToSection = (sectionId, index) => {
    const targetEl = document.getElementById(sectionId);
    if (!targetEl) {
        return;
    }
    const targetY = index === 0
        ? 0
        : clamp(targetEl.getBoundingClientRect().top + window.scrollY - 28, 0, maxScroll);
    window.scrollTo({
        top: targetY,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth"
    });
};

tocItems.forEach((item) => {
    item.link.addEventListener("mouseenter", () => {
        item.isHovered = true;
        requestRender();
    });
    item.link.addEventListener("mouseleave", () => {
        item.isHovered = false;
        requestRender();
    });
    item.link.addEventListener("focus", () => {
        item.isHovered = true;
        requestRender();
    });
    item.link.addEventListener("blur", () => {
        item.isHovered = false;
        requestRender();
    });
    item.link.addEventListener("click", (event) => {
        event.preventDefault();
        jumpToSection(item.id, item.index);
    });
});

// Mobile HUD drawer & horizontal tick scrubber
const toggleDrawer = () => setMobileDrawerOpen(!isMobileDrawerOpen);

mobileToggleBtn?.addEventListener("click", toggleDrawer);
mobileCurrentBtn?.addEventListener("click", toggleDrawer);

mobileLinks.forEach((link, idx) => {
    link.addEventListener("click", (event) => {
        event.preventDefault();
        setMobileDrawerOpen(false);
        jumpToSection(link.hash.slice(1), idx);
    });
});

document.addEventListener("pointerdown", (event) => {
    if (isMobileDrawerOpen && mobileNavEl && !mobileNavEl.contains(event.target)) {
        setMobileDrawerOpen(false);
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isMobileDrawerOpen) {
        setMobileDrawerOpen(false);
    }
});

const scrubMobileX = (clientX) => {
    if (!mobileScrubStrip) {
        return;
    }
    const rect = mobileScrubStrip.getBoundingClientRect();
    const ratio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    window.scrollTo({ top: ratio * maxScroll, behavior: "instant" });
};

mobileScrubStrip?.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
        return;
    }
    isMobileScrubbing = true;
    mobileScrubStrip.setPointerCapture(event.pointerId);
    scrubMobileX(event.clientX);
});

mobileScrubStrip?.addEventListener("pointermove", (event) => {
    if (!isMobileScrubbing) {
        return;
    }
    scrubMobileX(event.clientX);
});

const endMobileScrub = (event) => {
    if (!isMobileScrubbing) {
        return;
    }
    isMobileScrubbing = false;
    if (mobileScrubStrip?.hasPointerCapture(event.pointerId)) {
        mobileScrubStrip.releasePointerCapture(event.pointerId);
    }
};

mobileScrubStrip?.addEventListener("pointerup", endMobileScrub);
mobileScrubStrip?.addEventListener("pointercancel", endMobileScrub);

mobileScrubStrip?.addEventListener("keydown", (event) => {
    const step = vh * 0.12;
    let target = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") target = window.scrollY + step;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") target = window.scrollY - step;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = maxScroll;

    if (target !== null) {
        event.preventDefault();
        window.scrollTo({
            top: clamp(target, 0, maxScroll),
            behavior: prefersReducedMotion.matches ? "auto" : "smooth"
        });
    }
});

window.addEventListener("scroll", () => requestRender(false), { passive: true });
window.addEventListener("resize", () => requestRender(true));
desktopMedia.addEventListener("change", () => requestRender(true));
prefersReducedMotion.addEventListener("change", () => requestRender());

if ("ResizeObserver" in window) {
    new ResizeObserver(() => requestRender(true)).observe(document.querySelector(".container"));
}

if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => requestRender(true));
}

measureLayout();
requestRender(false);
