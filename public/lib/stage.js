// Homepage stage: the frame holds still while the page scrolls, and the
// statement in it changes with scroll position, crossfading in place. The frame
// is the visible screen and each statement is sized to fill it; a screen too
// short for a statement shows them one after another as ordinary content.
// Static module because the site CSP allows only same-origin script files.
//
// Without this file the statements render one after another as ordinary
// content. With it, [data-stage] gets .stage--live, the frame pins, and
// [data-active] marks the current statement.

const stage = document.querySelector("[data-stage]");

if (stage) {
    const slides = Array.from(stage.querySelectorAll(".stage__slide"));
    const track = stage.querySelector(".stage__track");
    const index = stage.querySelector(".stage__index");
    const items = index ? Array.from(index.querySelectorAll("[data-goto]")) : [];
    const jumps = Array.from(stage.querySelectorAll("[data-goto]"));
    const count = slides.length;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    const live = () => stage.classList.contains("stage--live");
    let current = -1;
    let queued = false;

    // The header and footer hold still only when both fit with the frame
    // keeping at least two thirds of the screen (.stage--fit, see global.css).
    const header = document.querySelector(".site-header");
    const footer = document.querySelector(".site-footer");
    const identity = stage.querySelector(".stage__identity");
    const frame = stage.querySelector(".stage__frame");
    const oneColumn = window.matchMedia("(width < 64rem)");
    const smallest = 0.75;
    const largest = 1.8;

    // One column: scale each statement's type to the height left between the
    // name and the index. False when one cannot fit at the smallest size.
    function size(headerHeight) {
        const style = getComputedStyle(frame);
        const lead = parseFloat(stage.style.getPropertyValue("--stage-lead")) || 0;
        const room = frame.clientHeight - parseFloat(style.paddingTop) - (parseFloat(style.paddingBottom) - lead)
            - identity.offsetHeight - index.offsetHeight - 2 * (parseFloat(style.rowGap) || 0);
        return slides.every((slide, position) => {
            // The first statement shows with the header still above the frame.
            const space = position === 0 && !stage.classList.contains("stage--fit") ? room - headerHeight : room;
            const fitsAt = (scale) => {
                slide.style.setProperty("--fit", scale.toFixed(3));
                return slide.offsetHeight <= space;
            };
            if (fitsAt(largest)) return true;
            if (!fitsAt(smallest)) return false;
            let low = smallest;
            let high = largest;
            for (let step = 0; step < 7; step += 1) {
                const middle = (low + high) / 2;
                if (fitsAt(middle)) low = middle;
                else high = middle;
            }
            return fitsAt(low);
        });
    }

    const fit = () => {
        const headerHeight = header ? header.offsetHeight : 0;
        const footerHeight = footer ? footer.offsetHeight : 0;
        stage.style.setProperty("--stage-header", `${headerHeight}px`);
        stage.style.setProperty("--stage-footer", `${footerHeight}px`);
        const room = window.innerHeight - headerHeight - footerHeight;
        stage.classList.add("stage--live");
        stage.classList.toggle("stage--fit", room >= window.innerHeight * (2 / 3));
        if (index) index.hidden = false;
        const fits = oneColumn.matches ? size(headerHeight) : frame.scrollHeight <= frame.clientHeight + 16;
        if (!fits) {
            stage.classList.remove("stage--live", "stage--fit");
            if (index) index.hidden = true;
            current = -1;
            delete stage.dataset.active;
            slides.forEach((slide) => slide.removeAttribute("data-active"));
        }
    };
    fit();
    if ("ResizeObserver" in window) {
        const watch = new ResizeObserver(() => { fit(); measure(); });
        if (header) watch.observe(header);
        if (footer) watch.observe(footer);
    }
    document.fonts?.ready.then(() => { fit(); measure(); });
    stage.style.setProperty("--stage-steps", String(count));

    // One step between each pair of statements; the last arrives at the end.
    const stepLength = () => track.offsetHeight / Math.max(1, count - 1);
    // Scroll position where the frame pins: the stage's top, less the frame's
    // sticky offset (the header's height when the stage is live).
    const pinStart = () =>
        stage.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(frame).top) || 0);

    function show(step) {
        if (step === current) return;
        current = step;
        stage.dataset.active = String(step);
        slides.forEach((slide, position) => {
            if (position === step) slide.setAttribute("data-active", "");
            else slide.removeAttribute("data-active");
        });
        items.forEach((item) => {
            const target = Number(item.dataset.goto);
            if (target === step) item.setAttribute("aria-current", "step");
            else item.removeAttribute("aria-current");
        });
    }

    function measure() {
        queued = false;
        if (!live()) return;
        // The header still on screen above an unfitted frame (see global.css).
        const lead = stage.classList.contains("stage--fit") ? 0 : Math.max(0, stage.getBoundingClientRect().top);
        stage.style.setProperty("--stage-lead", `${lead}px`);
        const offset = window.scrollY - pinStart();
        const progress = Math.min(1, Math.max(0, offset / (track.offsetHeight || 1)));
        stage.style.setProperty("--stage-progress", progress.toFixed(4));
        const step = Math.min(count - 1, Math.max(0, Math.round(offset / stepLength())));
        show(step);
    }

    function goTo(step, smooth) {
        const behavior = smooth && !reduce.matches ? "smooth" : "auto";
        if (!live()) {
            slides[step].scrollIntoView({ behavior });
            return;
        }
        window.scrollTo({ top: pinStart() + step * stepLength(), behavior });
    }

    window.addEventListener("scroll", () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(measure);
    }, { passive: true });

    // A phone's browser bars resize the window while scrolling; only a new
    // width or a real change of height needs the type sized again.
    let width = window.innerWidth;
    let height = window.innerHeight;
    window.addEventListener("resize", () => {
        if (window.innerWidth !== width || Math.abs(window.innerHeight - height) > 120) {
            width = window.innerWidth;
            height = window.innerHeight;
            fit();
        }
        measure();
    });

    // The index and the two halves of the tagline both jump to their statement.
    jumps.forEach((item) => {
        item.addEventListener("click", () => goTo(Number(item.dataset.goto), true));
    });

    // Arrow keys step through the statements while the stage is on screen.
    document.addEventListener("keydown", (event) => {
        if (!live() || event.altKey || event.ctrlKey || event.metaKey) return;
        const target = event.target;
        if (target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
        const offset = window.scrollY - pinStart();
        if (offset < -1 || offset > track.offsetHeight + 1) return;
        if (event.key === "ArrowDown" || event.key === "ArrowRight") {
            if (current >= count - 1) return;
            event.preventDefault();
            goTo(current + 1, true);
        } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
            if (current <= 0) return;
            event.preventDefault();
            goTo(current - 1, true);
        }
    });

    // A keyboard user tabbing into a statement that is not showing brings it up.
    slides.forEach((slide, position) => {
        slide.addEventListener("focusin", () => {
            if (live() && position !== current) goTo(position, false);
        });
    });

    measure();
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add("stage--ready")));
}
