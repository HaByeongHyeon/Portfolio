(function () {
    var cards = document.querySelectorAll(".merit-card");

    if (!cards.length) {
        return;
    }

    cards.forEach(function (card) {
        card.querySelectorAll(".progress-bar").forEach(function (bar) {
            var score = bar.querySelector("span");
            var value = score ? parseFloat(score.textContent) : 0;

            if (isNaN(value)) {
                value = 0;
            }

            value = Math.max(0, Math.min(100, value));
            bar.style.setProperty("--score", value + "%");
        });
    });

    function play(card) {
        card.classList.add("is-animated");
    }

    if (!("IntersectionObserver" in window)) {
        cards.forEach(play);
        return;
    }

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) {
                return;
            }

            play(entry.target);
            observer.unobserve(entry.target);
        });
    }, {
        root: null,
        rootMargin: "0px 0px -50% 0px",
        threshold: 0
    });

    cards.forEach(function (card) {
        observer.observe(card);
    });
})();

(function () {
    var section = document.querySelector(".about-sec");

    if (!section || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined" || typeof Observer === "undefined") {
        return;
    }

    var title = section.querySelector(".about-title");
    var content = section.querySelector(".about-content");
    var titleScreen = section.querySelector(".about-container");

    if (!title || !content || !titleScreen) {
        return;
    }

    gsap.registerPlugin(ScrollTrigger, Observer);

    var mm = gsap.matchMedia();

    mm.add("(min-width: 1024px)", function () {
    var phase = "idle";
    var acceptAt = 0;
    var trigger;
    var input;

    gsap.set(content, { opacity: 0 });

    function clampScroll() {
        if (phase !== "arming" && phase !== "ready" && phase !== "playing" && phase !== "shown" && phase !== "reversing") {
            return;
        }

        var hold = trigger.start + 2;

        if (Math.abs(window.scrollY - hold) > 1) {
            window.scrollTo(0, hold);
        }
    }

    function leavePin() {
        if (phase !== "arming" && phase !== "ready") {
            return;
        }

        phase = "idle";
        input.disable();
        window.scrollTo(0, Math.max(0, trigger.start - 8));
    }

    function settle() {
        var top = trigger.start;

        phase = "done";
        input.disable();
        gsap.set(content, { clearProps: "transform,opacity" });
        gsap.set(title, { clearProps: "transform,opacity" });
        titleScreen.style.height = "0px";
        titleScreen.style.overflow = "hidden";
        trigger.kill(true);
        window.scrollTo(0, top);
        ScrollTrigger.refresh();
    }

    var timeline = gsap.timeline({
        paused: true,
        onComplete: function () {
            phase = "shown";
        },
        onReverseComplete: function () {
            phase = "ready";
        }
    });

    timeline
        .to(title, {
            y: "-18vh",
            scale: 0.7,
            opacity: 0,
            duration: 0.8,
            ease: "power2.in",
            transformOrigin: "50% 50%"
        })
        .to(content, {
            y: function () {
                return -titleScreen.offsetHeight;
            },
            opacity: 1,
            duration: 0.95,
            ease: "power2.out"
        }, "+=0.3");

    function play() {
        if (phase !== "ready" && phase !== "reversing") {
            return;
        }

        phase = "playing";
        timeline.play();
    }

    function reversePlay() {
        if (phase !== "shown" && phase !== "playing") {
            return;
        }

        phase = "reversing";
        timeline.reverse();
    }

    trigger = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: function () {
            return "+=" + titleScreen.offsetHeight;
        },
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        onToggle: function (self) {
            if (phase === "done" || phase === "playing" || phase === "shown" || phase === "reversing") {
                return;
            }

            if (self.isActive) {
                phase = "arming";
                acceptAt = performance.now() + 180;
                input.enable();
                gsap.delayedCall(0.18, function () {
                    if (phase === "arming") {
                        phase = "ready";
                    }
                });
            } else if (phase === "arming" || phase === "ready") {
                phase = "idle";
                input.disable();
            }
        }
    });

    input = Observer.create({
        type: "wheel,touch",
        wheelSpeed: -1,
        tolerance: 12,
        preventDefault: true,
        onUp: function () {
            if (performance.now() < acceptAt && phase !== "shown" && phase !== "reversing") {
                return;
            }

            if (phase === "shown") {
                settle();
                return;
            }

            if (phase === "ready" || phase === "reversing") {
                play();
            }
        },
        onDown: function () {
            if (phase === "shown" || phase === "playing") {
                reversePlay();
                return;
            }

            leavePin();
        }
    });

    input.disable();
    gsap.ticker.add(clampScroll);

    function onKeyDown(event) {
        var down = event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ";
        var up = event.key === "ArrowUp" || event.key === "PageUp";

        if (!down && !up) {
            return;
        }

        if (phase !== "arming" && phase !== "ready" && phase !== "playing" && phase !== "shown" && phase !== "reversing") {
            return;
        }

        event.preventDefault();

        if (down) {
            if (phase === "shown") {
                settle();
            } else if (phase === "ready" || phase === "reversing") {
                play();
            }
        } else if (phase === "shown" || phase === "playing") {
            reversePlay();
        } else if (phase === "ready") {
            leavePin();
        }
    }

    window.addEventListener("keydown", onKeyDown);

    return function () {
        window.removeEventListener("keydown", onKeyDown);
        gsap.ticker.remove(clampScroll);
        input.kill();
        trigger.kill(true);
        timeline.kill();
        gsap.set([title, content], { clearProps: "transform,opacity" });
        titleScreen.style.height = "";
        titleScreen.style.overflow = "";
        ScrollTrigger.refresh();
    };
    });
})();

(function () {
    var section = document.querySelector(".merit-sec");

    if (!section || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
        return;
    }

    var list = section.querySelector(".merit-content");
    var cards = gsap.utils.toArray(section.querySelectorAll(".merit-card"));

    if (!list || cards.length < 2) {
        return;
    }

    gsap.registerPlugin(ScrollTrigger);

    var peek = 0;
    var fit = 1;
    var timeline;

    function layout() {
        gsap.set(cards, {
            clearProps: "transform,top,left,width,height,minHeight,zIndex,position"
        });
        gsap.set(list, { clearProps: "height" });

        peek = parseFloat(window.getComputedStyle(cards[0]).paddingTop) || 0;

        var sizes = cards.map(function (card) {
            return {
                width: card.offsetWidth,
                height: card.offsetHeight
            };
        });
        var cardHeight = sizes.reduce(function (max, size) {
            return Math.max(max, size.height);
        }, 0);
        var container = section.querySelector(".merit-container");
        var bottomGap = container ? parseFloat(window.getComputedStyle(container).paddingBottom) || 0 : 0;
        var available = section.clientHeight - (list.getBoundingClientRect().top - section.getBoundingClientRect().top) - bottomGap;
        var needed = cardHeight + peek * (cards.length - 1);

        fit = needed > 0 ? Math.min(1, available / needed) : 1;
        if (!isFinite(fit) || fit <= 0) {
            fit = 1;
        }

        gsap.set(list, { height: needed * fit });
        cards.forEach(function (card, index) {
            gsap.set(card, {
                position: "absolute",
                top: 0,
                left: "50%",
                xPercent: -50,
                width: sizes[index].width,
                height: cardHeight,
                minHeight: cardHeight,
                zIndex: index + 1,
                scale: fit,
                transformOrigin: "center top",
                y: index === 0 ? 0 : window.innerHeight
            });
        });
    }

    ScrollTrigger.addEventListener("refreshInit", layout);
    layout();

    timeline = gsap.timeline({
        scrollTrigger: {
            trigger: section,
            start: "top top",
            end: function () {
                return "+=" + window.innerHeight * (cards.length - 1);
            },
            pin: true,
            pinSpacing: true,
            scrub: true,
            invalidateOnRefresh: true
        }
    });

    cards.forEach(function (card, index) {
        if (index === 0) {
            return;
        }

        timeline.fromTo(card, {
            y: function () {
                return window.innerHeight;
            }
        }, {
            y: function () {
                return index * peek * fit;
            },
            ease: "none",
            duration: 1
        }, index - 1);
    });
})();

(function () {
    if (typeof gsap === "undefined") {
        return;
    }

    var words = gsap.utils.toArray(".merit-sec .merit-word");

    if (!words.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    words.forEach(function (word, index) {
        var style = window.getComputedStyle(word);
        var duration = parseFloat(style.getPropertyValue("--dur")) || 6 + index;
        var delay = parseFloat(style.getPropertyValue("--d")) || 0;
        var direction = parseFloat(style.getPropertyValue("--dir")) < 0 ? -1 : 1;
        var start = (delay / duration) * Math.PI * 2 * direction;
        var motion = { angle: start };

        gsap.to(motion, {
            angle: start + Math.PI * 2 * direction,
            duration: duration,
            ease: "none",
            repeat: -1,
            onUpdate: function () {
                var radius = parseFloat(window.getComputedStyle(word).getPropertyValue("--r")) || 28;

                gsap.set(word, {
                    x: Math.cos(motion.angle) * radius,
                    y: Math.sin(motion.angle) * radius
                });
            }
        });
    });
})();

(function () {
    var footer = document.querySelector(".footer-sec");

    if (!footer || typeof Matter === "undefined") {
        return;
    }

    var stage = footer.querySelector(".footer-physics");
    var pills = stage ? [].slice.call(stage.querySelectorAll(".footer-pill")) : [];

    if (!stage || !pills.length) {
        return;
    }

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var Engine = Matter.Engine;
    var Bodies = Matter.Bodies;
    var Composite = Matter.Composite;
    var Mouse = Matter.Mouse;
    var MouseConstraint = Matter.MouseConstraint;

    var engine = null;
    var mouseConstraint = null;
    var pointerMouse = null;
    var raf = 0;
    var timers = [];
    var bodies = [];
    var started = false;
    var lastWidth = window.innerWidth;
    var WALL = 400;

    function place(el, x, y, angle) {
        el.style.transform = "translate(" + (x - el.offsetWidth / 2) + "px, " +
            (y - el.offsetHeight / 2) + "px) rotate(" + angle + "rad)";
    }

    function releaseWheel() {
        if (!pointerMouse) {
            return;
        }

        stage.removeEventListener("mousewheel", pointerMouse.mousewheel);
        stage.removeEventListener("DOMMouseScroll", pointerMouse.mousewheel);
        stage.removeEventListener("touchmove", pointerMouse.mousemove);
    }

    function stop() {
        releaseWheel();
        pointerMouse = null;
        cancelAnimationFrame(raf);
        raf = 0;
        timers.forEach(clearTimeout);
        timers = [];

        if (engine) {
            Composite.clear(engine.world, false);
            Engine.clear(engine);
        }

        engine = null;
        mouseConstraint = null;
        bodies = [];
    }

    function reset() {
        stop();
        started = false;
        pills.forEach(function (el) {
            el.classList.remove("is-on");
            el.style.transform = "";
        });
    }

    function placeStatic() {
        var width = stage.clientWidth;
        var height = stage.clientHeight;
        var cols = Math.max(1, Math.floor(width / 170));

        pills.forEach(function (el, index) {
            var col = index % cols;
            var row = Math.floor(index / cols);
            var x = (col + 0.5) * (width / cols);
            var y = height - 40 - row * 56;
            place(el, x, Math.max(el.offsetHeight / 2, y), 0);
            el.classList.add("is-on");
        });
    }

    function start() {
        reset();
        started = true;

        if (reduceMotion) {
            placeStatic();
            return;
        }

        var width = stage.clientWidth;
        var height = stage.clientHeight;

        engine = Engine.create({ enableSleeping: true });
        engine.gravity.y = 1.2;

        Composite.add(engine.world, [
            Bodies.rectangle(width / 2, height + WALL / 2, width * 2, WALL, { isStatic: true }),
            Bodies.rectangle(-WALL / 2, height / 2, WALL, height * 4, { isStatic: true }),
            Bodies.rectangle(width + WALL / 2, height / 2, WALL, height * 4, { isStatic: true })
        ]);

        var mouse = Mouse.create(stage);
        pointerMouse = mouse;
        releaseWheel();
        mouseConstraint = MouseConstraint.create(engine, {
            mouse: mouse,
            constraint: { stiffness: 0.2, render: { visible: false } }
        });
        Composite.add(engine.world, mouseConstraint);

        pills.forEach(function (el, index) {
            var w = el.offsetWidth;
            var h = el.offsetHeight;
            var half = Math.max(w, h) / 2;
            var x = Math.min(Math.max(Math.random() * width, half), width - half);

            timers.push(setTimeout(function () {
                if (!engine) {
                    return;
                }

                var body = Bodies.rectangle(x, -h - 40, w, h, {
                    chamfer: { radius: h / 2 - 1 },
                    restitution: 0.35,
                    friction: 0.5,
                    frictionAir: 0.012,
                    density: 0.002
                });

                Composite.add(engine.world, body);
                bodies.push([el, body]);
                place(el, body.position.x, body.position.y, body.angle);
                el.classList.add("is-on");
            }, index * 150));
        });

        var last = performance.now();

        function tick(now) {
            if (!engine) {
                return;
            }

            Engine.update(engine, Math.min(now - last, 32));
            last = now;

            bodies.forEach(function (pair) {
                place(pair[0], pair[1].position.x, pair[1].position.y, pair[1].angle);
            });

            var settled = bodies.length === pills.length &&
                bodies.every(function (pair) {
                    return pair[1].isSleeping;
                });

            if (settled && !(mouseConstraint && mouseConstraint.body)) {
                raf = 0;
                return;
            }

            raf = requestAnimationFrame(tick);
        }

        raf = requestAnimationFrame(tick);

        // Keep the loop alive while the user drags a pill.
        stage.addEventListener("mousedown", wake);
        stage.addEventListener("touchstart", wake, { passive: true });
    }

    function wake() {
        if (engine && !raf) {
            var last = performance.now();
            raf = requestAnimationFrame(function step(now) {
                if (!engine) {
                    return;
                }

                Engine.update(engine, Math.min(now - last, 32));
                last = now;

                bodies.forEach(function (pair) {
                    place(pair[0], pair[1].position.x, pair[1].position.y, pair[1].angle);
                });

                raf = requestAnimationFrame(step);
            });
        }
    }

    function onEnter() {
        if (!started) {
            start();
        }
    }

    if (typeof ScrollTrigger !== "undefined") {
        ScrollTrigger.create({ trigger: footer, start: "top 75%", onEnter: onEnter });
        ScrollTrigger.create({ trigger: footer, start: "top bottom", onLeaveBack: reset });
    } else {
        onEnter();
    }

    var resizeTimer = 0;
    window.addEventListener("resize", function () {
        if (window.innerWidth === lastWidth) {
            return;
        }

        lastWidth = window.innerWidth;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            if (started) {
                start();
            }
        }, 200);
    });
})();

(function () {
    var openBtn = document.querySelector(".footer-contact-btn");
    var popup = document.querySelector(".contact-popup");

    if (!openBtn || !popup) {
        return;
    }

    var scrollLock = "";

    function openPopup() {
        scrollLock = document.documentElement.style.overflow;
        document.documentElement.style.overflow = "hidden";
        popup.classList.add("is-open");
        popup.setAttribute("aria-hidden", "false");
    }

    function closePopup() {
        popup.classList.remove("is-open");
        popup.setAttribute("aria-hidden", "true");
        document.documentElement.style.overflow = scrollLock;
    }

    openBtn.addEventListener("click", openPopup);

    popup.addEventListener("click", function (event) {
        if (event.target === popup) {
            closePopup();
        }
    });

    window.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && popup.classList.contains("is-open")) {
            closePopup();
        }
    });
})();

(function () {
    var header = document.querySelector(".header");
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.querySelector(".nav");

    if (!header || !toggle || !nav) {
        return;
    }

    var scrollLock = "";

    function openMenu() {
        scrollLock = document.documentElement.style.overflow;
        document.documentElement.style.overflow = "hidden";
        header.classList.add("is-open");
        toggle.setAttribute("aria-expanded", "true");
        toggle.setAttribute("aria-label", "메뉴 닫기");
    }

    function closeMenu() {
        header.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "메뉴 열기");
        document.documentElement.style.overflow = scrollLock;
    }

    toggle.addEventListener("click", function () {
        if (header.classList.contains("is-open")) {
            closeMenu();
        } else {
            openMenu();
        }
    });

    nav.addEventListener("click", function (event) {
        if (event.target.closest("a")) {
            closeMenu();
        }
    });

    document.addEventListener("click", function (event) {
        if (!header.classList.contains("is-open")) {
            return;
        }

        if (!header.contains(event.target)) {
            closeMenu();
        }
    });

    window.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && header.classList.contains("is-open")) {
            closeMenu();
        }
    });
})();
