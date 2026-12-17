// main.js — Interactive landing preview and scroll reveal

(function () {
    "use strict";

    const PERIOD_PRESETS = {
        week: {
            label: "This Week · Total Spent",
            delta: "↓ 6% vs last week",
            categories: { Bills: 850, Food: 1120, Health: 400, Transport: 680 },
            recent: [
                { name: "Lunch & Groceries", cat: "Food", amt: 640 },
                { name: "Metro Recharge", cat: "Transport", amt: 300 },
            ],
        },
        month: {
            label: "March 2026 · Total Spent",
            delta: "↓ 11% vs Feb",
            categories: { Bills: 4500, Food: 3200, Health: 2050, Transport: 2700 },
            recent: [
                { name: "Electricity & Wi-Fi", cat: "Bills", amt: 1850 },
                { name: "Lunch & Groceries", cat: "Food", amt: 640 },
            ],
        },
        quarter: {
            label: "Last 3 Months · Total Spent",
            delta: "On budget",
            categories: { Bills: 13400, Food: 9850, Health: 5400, Transport: 7250 },
            recent: [
                { name: "Quarterly Internet", cat: "Bills", amt: 2999 },
                { name: "Annual Checkup", cat: "Health", amt: 2400 },
            ],
        },
    };

    function formatRupees(amount) {
        return "₹" + Number(amount).toLocaleString("en-IN");
    }

    function initDemoWidget() {
        const widget = document.querySelector("[data-demo-widget]");
        if (!widget) return;

        const tabs = widget.querySelectorAll("[data-period]");
        const resetBtn = widget.querySelector("[data-demo-reset]");
        const periodLabelEl = widget.querySelector("[data-demo-period-label]");
        const totalEl = widget.querySelector("[data-demo-total]");
        const deltaEl = widget.querySelector("[data-demo-delta]");
        const recentListEl = widget.querySelector("[data-demo-recent]");
        const quickChips = widget.querySelectorAll("[data-add-cat]");

        let activePeriod = "month";
        let state = clonePeriod(activePeriod);
        let modified = false;

        function clonePeriod(period) {
            const preset = PERIOD_PRESETS[period];
            return {
                label: preset.label,
                delta: preset.delta,
                categories: { ...preset.categories },
                recent: preset.recent.map((item) => ({ ...item })),
            };
        }

        function render() {
            const values = Object.values(state.categories);
            const total = values.reduce((sum, val) => sum + val, 0);
            const maxVal = Math.max(...values, 1);

            periodLabelEl.textContent = state.label;
            totalEl.textContent = formatRupees(total);
            deltaEl.textContent = modified ? "Updated live" : state.delta;

            Object.entries(state.categories).forEach(([cat, amount]) => {
                const row = widget.querySelector(`[data-cat-row="${cat}"]`);
                if (!row) return;
                const bar = row.querySelector(".mock-bar");
                const amtEl = row.querySelector(".mock-amt");
                const widthPct = Math.max(12, Math.round((amount / maxVal) * 86));
                bar.style.width = `${widthPct}%`;
                amtEl.textContent = formatRupees(amount);
            });

            recentListEl.innerHTML = "";
            state.recent.slice(0, 3).forEach((entry) => {
                const li = document.createElement("li");
                const nameSpan = document.createElement("span");
                nameSpan.className = "recent-name";
                nameSpan.textContent = entry.name;

                const metaSpan = document.createElement("span");
                metaSpan.className = "recent-meta";
                metaSpan.textContent = `${entry.cat} · ${formatRupees(entry.amt)}`;

                li.appendChild(nameSpan);
                li.appendChild(metaSpan);
                recentListEl.appendChild(li);
            });

            resetBtn.hidden = !modified;
        }

        tabs.forEach((tab) => {
            tab.addEventListener("click", () => {
                const nextPeriod = tab.dataset.period;
                if (!PERIOD_PRESETS[nextPeriod]) return;
                activePeriod = nextPeriod;
                state = clonePeriod(activePeriod);
                modified = false;

                tabs.forEach((btn) => {
                    const isCurrent = btn === tab;
                    btn.classList.toggle("is-active", isCurrent);
                    btn.setAttribute("aria-selected", String(isCurrent));
                });

                render();
            });
        });

        quickChips.forEach((chip) => {
            chip.addEventListener("click", () => {
                const cat = chip.dataset.addCat;
                const amt = Number(chip.dataset.addAmt || 0);
                const label = chip.dataset.addLabel || cat;
                if (!cat || !amt || !(cat in state.categories)) return;

                state.categories[cat] += amt;
                state.recent.unshift({ name: label, cat, amt });
                modified = true;
                render();
            });
        });

        resetBtn.addEventListener("click", () => {
            state = clonePeriod(activePeriod);
            modified = false;
            render();
        });

        render();
    }

    function initScrollReveal() {
        const items = document.querySelectorAll(".reveal");
        if (!items.length) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reducedMotion || !("IntersectionObserver" in window)) {
            items.forEach((el) => el.classList.add("is-visible"));
            return;
        }

        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        obs.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
        );

        items.forEach((el) => observer.observe(el));
    }

    function initVideoModal() {
        const modal = document.querySelector("[data-video-modal]");
        const openTriggers = document.querySelectorAll("[data-video-modal-open]");
        if (!modal || !openTriggers.length) return;

        const closeBtn = modal.querySelector("[data-video-modal-close]");
        const iframe = modal.querySelector("iframe[data-video-src]");
        let lastFocusedEl = null;

        function openModal(trigger) {
            lastFocusedEl = trigger || document.activeElement;
            if (iframe && iframe.dataset.videoSrc) {
                iframe.src = iframe.dataset.videoSrc;
            }
            modal.hidden = false;
            document.body.style.overflow = "hidden";
            if (closeBtn) closeBtn.focus();
        }

        function closeModal() {
            if (modal.hidden) return;
            modal.hidden = true;
            document.body.style.overflow = "";
            if (iframe) {
                // Clearing src stops the embedded YouTube player immediately
                iframe.src = "";
            }
            if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
                lastFocusedEl.focus();
            }
        }

        openTriggers.forEach((btn) => {
            btn.addEventListener("click", () => openModal(btn));
        });

        if (closeBtn) {
            closeBtn.addEventListener("click", closeModal);
        }

        modal.addEventListener("click", (event) => {
            if (event.target === modal) {
                closeModal();
            }
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && !modal.hidden) {
                closeModal();
            }
        });
    }

    document.addEventListener("DOMContentLoaded", () => {
        initDemoWidget();
        initScrollReveal();
        initVideoModal();
    });
})();
