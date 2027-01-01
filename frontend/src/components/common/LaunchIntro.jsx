import React, { useEffect, useRef, useState } from "react";
import "./LaunchIntro.css";

/* ============================================================================
   EVOLVEX LAUNCH INTRO  --  "evolve" + X, reveal from inside the X

   Modelled on the real X (Twitter) launch, measured frame by frame:
     1. enter      "evolve" rolls up letter by letter, the X fades in (no bounce)
     2. hold       a calm beat so the lockup can be read
     3. compress   the word rolls away while the X glides to centre and is
                   PRESSED DOWN to ~68% -- slow, heavy, like a loaded spring
     4. settle     a tiny held beat at the bottom
     5. explode    the X releases and accelerates continuously (starts from rest,
                   so there is no "snap") until the page is revealed from INSIDE it

   One requestAnimationFrame loop sets styles directly (no React re-render per
   frame). The page's autoplay videos are paused while the intro runs so the
   animation gets the whole frame budget, then resumed at the release.

   Plays once per full page load (not every time you navigate back to Home).
   ============================================================================ */

// ---- the one knob -----------------------------------------------------------
// 1 = as designed (~1.9 s).  0.85 = a little faster.  1.25 = more languid.
const SPEED = 1;

// ---- timeline (ms at SPEED = 1) ---------------------------------------------
const ms = (v) => v * SPEED;
const LETTER_START = ms(100); // first letter begins rolling up
const LETTER_STAGGER = ms(42); // delay between letters
const LETTER_DUR = ms(520); // each letter's roll
const ENTER_END = ms(830); // lockup fully formed
const HOLD = ms(200); // calm beat
const COMP_START = ENTER_END + HOLD; // 1030 -- word leaves, X compresses
const COMP_DUR = ms(450); // the heavy press-down
const SETTLE = ms(30); // held beat at the bottom
const ZOOM_START = COMP_START + COMP_DUR + SETTLE; // 1510 -- release
const ZOOM = ms(420); // the explosion
const TOTAL = ZOOM_START + ZOOM; // ~1930 ms

const SQUEEZE = 0.68; // how small the X is pressed (the real X goes to ~0.67)
const WORD = "evolve".split("");

// Bold X (normalised to 0-100)
const X_POINTS = [
    [5.3, 0], [33.42, 0], [51.01, 30.35], [71.46, 0], [100, 0], [61.28, 47.94],
    [98.91, 100], [73.23, 100], [51.6, 65.84], [26.35, 100], [0, 100], [40.24, 50.21],
];
const POLYGON = X_POINTS.map((p) => p.join(",")).join(" ");

// ---- tiny math helpers ------------------------------------------------------
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const smoothstep = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);
const easeInCubic = (t) => t * t * t;
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Module-level flag: survives client-side navigation, resets on a real reload.
let introHasPlayed = false;

export default function LaunchIntro({ children }) {
    const [phase, setPhase] = useState(() => (introHasPlayed ? "done" : "intro"));
    const veilRef = useRef(null);
    const rimRef = useRef(null);
    const xRef = useRef(null);
    const letterRefs = useRef([]);

    useEffect(() => {
        if (phase === "done") return undefined;
        introHasPlayed = true;

        const veil = veilRef.current;
        const rim = rimRef.current;
        const x = xRef.current;
        const letters = letterRefs.current.filter(Boolean);
        if (!veil || !rim || !x || letters.length === 0) {
            setPhase("done");
            return undefined;
        }

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        // Pause the page's autoplay videos while the intro plays (calling pause()
        // also cancels a pending autoplay), then resume them at the release.
        const pausedVideos = [];
        document.querySelectorAll(".evolvex-page-underlay video").forEach((v) => {
            try {
                v.pause();
                pausedVideos.push(v);
            } catch (e) {
                /* ignore */
            }
        });
        const resumeVideos = () => {
            pausedVideos.splice(0).forEach((v) => {
                try {
                    const pr = v.play();
                    if (pr && pr.catch) pr.catch(() => {});
                } catch (e) {
                    /* ignore */
                }
            });
        };

        let raf = 0;
        let cancelled = false;
        let t0 = 0;
        let resumed = false;

        const finish = () => {
            document.body.style.overflow = prevOverflow;
            resumeVideos();
            setPhase("done");
        };

        // Reduced motion: a quick calm fade instead of the animation.
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            letters.forEach((l) => (l.style.cssText = "opacity:1;transform:none"));
            x.style.cssText = "opacity:1;transform:none";
            const id = window.setTimeout(finish, 450);
            return () => {
                window.clearTimeout(id);
                document.body.style.overflow = prevOverflow;
                resumeVideos();
            };
        }

        const W = window.innerWidth;
        const H = window.innerHeight;
        const frame = `M0 0H${W}V${H}H0Z`;

        // Geometry of the X. IMPORTANT: measured in start(), i.e. AFTER the wordmark
        // font is ready -- the wide font changes the lockup width, which moves the X.
        let rect = { width: 0, height: 0 };
        let startCX = 0;
        let startCY = 0;
        let finalScale = 1;
        const measure = () => {
            // The X starts with a CSS scale, which getBoundingClientRect() would
            // include, so take the true size from offsetWidth/Height. The centre is
            // unaffected (the scale is about the centre).
            const box = x.getBoundingClientRect();
            rect = { width: x.offsetWidth, height: x.offsetHeight };
            startCX = box.left + box.width / 2;
            startCY = box.top + box.height / 2;
            // Scale at which the solid centre of the X covers the whole viewport.
            finalScale =
                (W / 2 / (0.1 * rect.width) + H / 2 / (0.16 * rect.height)) * 1.2;
        };

        const render = (t) => {
            // ---------- the X: fade in, glide to centre, press down ----------
            const xOpacity = easeOutCubic(clamp(t / ms(420)));
            const scaleIn = 0.9 + 0.1 * easeOutQuart(clamp(t / ms(700)));

            const c = clamp((t - COMP_START) / COMP_DUR); // compress progress 0..1
            const glide = easeInOutCubic(c); // X travels to the screen centre
            const press = easeOutCubic(c); // decelerating press, like the real X
            const dx = (W / 2 - startCX) * glide;
            const dy = (H / 2 - startCY) * glide;

            // soft mint glow "charges up" while the X is pressed down
            const glow = 0.55 * easeOutCubic(clamp(t / ms(700))) + 0.45 * easeInOutSine(c);
            x.style.setProperty("--glow", glow.toFixed(3));

            // ---------- letters: roll up in, roll up out ----------
            letters.forEach((el, i) => {
                const enter = clamp((t - (LETTER_START + i * LETTER_STAGGER)) / LETTER_DUR);
                let y = (1 - easeOutQuint(enter)) * 110;
                let op = clamp(enter / 0.4);
                if (t > COMP_START) {
                    const out = clamp((t - COMP_START - i * ms(22)) / ms(260));
                    y = -easeInCubic(out) * 110;
                    op = 1 - out;
                }
                el.style.transform = `translate3d(0,${y.toFixed(2)}%,0)`;
                el.style.opacity = op.toFixed(3);
            });

            if (t < ZOOM_START) {
                x.style.opacity = xOpacity.toFixed(3);
                x.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${(
                    scaleIn *
                    (1 - (1 - SQUEEZE) * press)
                ).toFixed(4)})`;
                return;
            }

            // ---------- release: the explosion ----------
            if (!resumed) {
                resumed = true;
                resumeVideos();
            }
            const p = clamp((t - ZOOM_START) / ZOOM);
            const cx = W / 2;
            const cy = H / 2;
            // Starts from rest (so no snap), then accelerates continuously.
            const scale = SQUEEZE * Math.pow(finalScale / SQUEEZE, Math.pow(p, 3.2));

            // The mint X melts away so the page is seen INSIDE the X.
            const fade = smoothstep(0.04, 0.32, p);
            if (fade >= 1) {
                x.style.visibility = "hidden";
            } else {
                x.style.opacity = (1 - fade).toFixed(3);
                x.style.transform = `translate3d(${(W / 2 - startCX).toFixed(1)}px,${(
                    H / 2 -
                    startCY
                ).toFixed(1)}px,0) scale(${scale.toFixed(4)})`;
            }

            // Dark veil with an X-shaped hole (one path, even-odd): crisp at any size.
            const sx = (rect.width / 100) * scale;
            const sy = (rect.height / 100) * scale;
            let hole = "";
            for (let i = 0; i < X_POINTS.length; i++) {
                const px = cx + (X_POINTS[i][0] - 50) * sx;
                const py = cy + (X_POINTS[i][1] - 50) * sy;
                hole += `${i === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(1)}`;
            }
            veil.setAttribute("d", `${frame}${hole}Z`);

            // Thin mint rim light tracing the X edge; it starts bold and tapers
            // to a hairline as the X grows -- delicate, not heavy.
            rim.setAttribute("d", `${hole}Z`);
            rim.setAttribute("stroke-width", (3.2 - 1.8 * p).toFixed(2));
            rim.style.opacity = (
                smoothstep(0, 0.16, p) *
                (1 - smoothstep(0.8, 1, p))
            ).toFixed(3);
        };

        const tick = (now) => {
            if (cancelled) return;
            const t = now - t0;
            if (t >= TOTAL) {
                finish();
                return;
            }
            render(t);
            raf = requestAnimationFrame(tick);
        };

        const start = () => {
            if (cancelled) return;
            measure();
            t0 = performance.now();
            render(0);
            raf = requestAnimationFrame(tick);
        };

        // Start once the (embedded) font is ready, but never wait long.
        let started = false;
        const go = () => {
            if (started) return;
            started = true;
            start();
        };
        const failsafe = window.setTimeout(go, 250);
        if (document.fonts && document.fonts.load) {
            document.fonts
                .load('800 80px "EvolveX Syne"', "evolve")
                .then(go, go);
        } else {
            go();
        }

        return () => {
            cancelled = true;
            window.clearTimeout(failsafe);
            if (raf) cancelAnimationFrame(raf);
            document.body.style.overflow = prevOverflow;
            resumeVideos();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <>
            <div className="evolvex-page-underlay">{children}</div>

            {phase !== "done" && (
                <div className="evx-intro" aria-hidden="true">
                    {/* Dark veil. Its X-shaped hole is what reveals the page. */}
                    <svg className="evx-veil" width="100%" height="100%">
                        <path
                            ref={veilRef}
                            d={`M0 0H${window.innerWidth}V${window.innerHeight}H0Z`}
                            fill="#08090a"
                            fillRule="evenodd"
                        />
                        <path
                            ref={rimRef}
                            className="evx-rim"
                            d=""
                            fill="none"
                            stroke="#8de0a8"
                            strokeWidth="3"
                            strokeLinejoin="round"
                        />
                    </svg>

                    <div className="evx-stage">
                        <div className="evx-lockup">
                            <span className="evx-word">
                                {WORD.map((ch, i) => (
                                    <span className="evx-ch-wrap" key={i}>
                                        <span
                                            className="evx-ch"
                                            ref={(el) => (letterRefs.current[i] = el)}
                                        >
                                            {ch}
                                        </span>
                                    </span>
                                ))}
                            </span>

                            <span ref={xRef} className="evx-x">
                                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                                    <polygon points={POLYGON} fill="currentColor" />
                                </svg>
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
