// effects/canvas_1_squares.js — интеграция с внешней панелью (tabs)
function effect1(canvas) {
    // ---------- ОБЩАЯ СЕТКА ----------
    const ctx = canvas.getContext('2d');
    const GRID_STEP = 66;
    let gridPoints = [];      // {x, y} — левые верхние углы (для квадратов) или центры (для остальных)
    let canvasW = 0, canvasH = 0;
    let accentColor = '#ffd500';

    function updateAccentColor() {
        const comp = getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim();
        accentColor = (comp && comp !== '') ? comp : '#ffd500';
    }
    updateAccentColor();

    function computeGrid() {
        const cols = Math.ceil(canvasW / GRID_STEP) + 1;
        const rows = Math.ceil(canvasH / GRID_STEP) + 1;
        const points = [];
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                points.push({ x: col * GRID_STEP, y: row * GRID_STEP });
            }
        }
        return points;
    }

    function resizeCanvas() {
        canvasW = canvas.width = canvas.clientWidth;
        canvasH = canvas.height = canvas.clientHeight;
        gridPoints = computeGrid();
        if (activeEffect && activeEffect.onResize) {
            activeEffect.onResize(gridPoints, canvasW, canvasH);
        }
        if (activeEffect && activeEffect.draw) {
            activeEffect.draw(ctx, gridPoints, { x: mouseX, y: mouseY }, globalTime, 0, canvasW, canvasH);
        }
    }

    // ---------- МЫШЬ ----------
    let mouseX = -1000, mouseY = -1000;
    function handleMouseMove(e) {
         if (!canvas.isActive) return;  
        mouseX = e.clientX;
        mouseY = e.clientY;
        if (activeEffect && activeEffect.onMouseMove) activeEffect.onMouseMove(mouseX, mouseY);
    }
    function handleMouseOut() {
        mouseX = -1000;
        mouseY = -1000;
        if (activeEffect && activeEffect.onMouseLeave) activeEffect.onMouseLeave();
    }

    // ---------- ЦИКЛ АНИМАЦИИ ----------
    let activeEffect = null;
    let animId = null;
    let lastTimestamp = 0;
    let globalTime = 0;

    function animate(now) {
        if (!activeEffect) {
            animId = requestAnimationFrame(animate);
            return;
        }
        let delta = 0;
        if (lastTimestamp === 0) {
            lastTimestamp = now;
        } else {
            delta = Math.min(0.033, (now - lastTimestamp) / 1000);
            globalTime += delta;
        }
        lastTimestamp = now;

        if (activeEffect.draw) {
            activeEffect.draw(ctx, gridPoints, { x: mouseX, y: mouseY }, globalTime, delta, canvasW, canvasH);
        }
        animId = requestAnimationFrame(animate);
    }

    // ---------- ЭФФЕКТ 1: КВАДРАТЫ (зелёный фон, вырезание) ----------
    const effectSquares = {
        name: 'squares',
        influenceRadius: 150,
        maxSizeReduction: 0.3,
        baseRadius: 3,
        maxRadius: 8,
        size: GRID_STEP,

        onResize() {},

        draw(ctx, points, mouse, time, delta, w, h) {
            ctx.globalCompositeOperation = 'source-over'; // сброс на всякий случай
            ctx.fillStyle = accentColor;
            ctx.fillRect(0, 0, w, h);

            const infRad = this.influenceRadius;
            const maxRed = this.maxSizeReduction;
            const limitRad = infRad * 1.5;
            const limitRadSq = limitRad * limitRad;
            const baseR = this.baseRadius;
            const maxR = this.maxRadius;
            const sz = this.size;
            const half = sz / 2;

            const staticPath = new Path2D();
            const interactivePath = new Path2D();

            const addRoundedRect = (path, x, y, w, h, r) => {
                if (r <= 0) { path.rect(x, y, w, h); return; }
                r = Math.min(r, w/2, h/2);
                path.moveTo(x + r, y);
                path.lineTo(x + w - r, y);
                path.quadraticCurveTo(x + w, y, x + w, y + r);
                path.lineTo(x + w, y + h - r);
                path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
                path.lineTo(x + r, y + h);
                path.quadraticCurveTo(x, y + h, x, y + h - r);
                path.lineTo(x, y + r);
                path.quadraticCurveTo(x, y, x + r, y);
                path.closePath();
            };

            for (let p of points) {
                const left = p.x;
                const top = p.y;
                const centerX = left + half;
                const centerY = top + half;
                const dx = centerX - mouse.x;
                const dy = centerY - mouse.y;
                const distSq = dx*dx + dy*dy;

                if (distSq >= limitRadSq) {
                    addRoundedRect(staticPath, left, top, sz, sz, baseR);
                } else {
                    const dist = Math.sqrt(distSq);
                    let curSize, curRad = baseR;
                    if (dist < infRad) {
                        const t = dist / infRad;
                        curSize = sz * (1 - maxRed * (1 - t));
                        curRad = baseR + (maxR - baseR) * (1 - t);
                    } else {
                        curSize = sz;
                        curRad = baseR;
                    }
                    const offset = curSize / 2;
                    const x = centerX - offset;
                    const y = centerY - offset;
                    addRoundedRect(interactivePath, x, y, curSize, curSize, curRad);
                }
            }

            ctx.globalCompositeOperation = 'destination-out';
            ctx.fill(staticPath);
            ctx.fill(interactivePath);
            ctx.globalCompositeOperation = 'source-over';
        }
    };

       // ---------- ЭФФЕКТ 2: МЕРЦАНИЕ (чёрный фон, частицы, особые — крестики) ----------
    const effectGlow = {
        particleSize: 2,
        flickerSpeedMin: 0.5, flickerSpeedMax: 4.0,
        alphaMin: 0.6, alphaMax: 0.9,
        specialColor: '#ffd500',
        specialPercent: 10,
        specialDurationMin: 2000, specialDurationMax: 5000,
        radiusMinFactor: 0.05, radiusMaxFactor: 0.5,
        radiusSpeedMin: 0.3, radiusSpeedMax: 1.5,
        hidePercent: 25,
        hideDurationMin: 1000, hideDurationMax: 1500,
        hideIntervalMin: 100, hideIntervalMax: 150,

        particlesData: [],
        nextHideEventTime: 0,
        hideUntilTime: 0,
        whiteRGB: { r: 255, g: 255, b: 255 },
        specialRGB: null,

        initColors() {
            const hex = this.specialColor;
            this.specialRGB = {
                r: parseInt(hex.slice(1,3), 16),
                g: parseInt(hex.slice(3,5), 16),
                b: parseInt(hex.slice(5,7), 16)
            };
        },

        rebuildFromPoints(points) {
            const total = points.length;
            const specialCount = Math.floor(total * this.specialPercent / 100);
            const specialIndices = new Set();
            while (specialIndices.size < specialCount) {
                specialIndices.add(Math.floor(Math.random() * total));
            }
            this.particlesData = [];
            for (let i = 0; i < total; i++) {
                const base = points[i];
                const isSpecial = specialIndices.has(i);
                const radiusBase = this.particleSize * (this.radiusMinFactor + Math.random() * (this.radiusMaxFactor - this.radiusMinFactor));
                const radiusAmp = this.particleSize * (0.05 + Math.random() * 0.15);
                const radiusPhase = Math.random() * 2 * Math.PI;
                const radiusSpeed = this.radiusSpeedMin + Math.random() * (this.radiusSpeedMax - this.radiusSpeedMin);
                const data = {
                    x: base.x, y: base.y,
                    size: this.particleSize,
                    isSpecial,
                    radiusBase, radiusAmp, radiusPhase, radiusSpeed,
                    hidden: false
                };
                if (isSpecial) {
                    data.specialStart = performance.now();
                    data.specialDuration = this.specialDurationMin + Math.random() * (this.specialDurationMax - this.specialDurationMin);
                } else {
                    data.phase = Math.random() * 2 * Math.PI;
                    data.speed = this.flickerSpeedMin + Math.random() * (this.flickerSpeedMax - this.flickerSpeedMin);
                }
                this.particlesData.push(data);
            }
            this.resetTimers();
        },

        resetTimers() {
            const now = performance.now();
            const interval = this.hideIntervalMin + Math.random() * (this.hideIntervalMax - this.hideIntervalMin);
            this.nextHideEventTime = now + interval;
            this.hideUntilTime = 0;
        },

        onResize(points) {
            this.rebuildFromPoints(points);
        },

        roundedRect(ctx, x, y, w, h, r) {
            if (w < 2*r) r = w/2;
            if (h < 2*r) r = h/2;
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.lineTo(x + w - r, y);
            ctx.quadraticCurveTo(x + w, y, x + w, y + r);
            ctx.lineTo(x + w, y + h - r);
            ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
            ctx.lineTo(x + r, y + h);
            ctx.quadraticCurveTo(x, y + h, x, y + h - r);
            ctx.lineTo(x, y + r);
            ctx.quadraticCurveTo(x, y, x + r, y);
            ctx.closePath();
        },

        updateSpecialParticles(now) {
            for (let p of this.particlesData) {
                if (p.isSpecial) {
                    const elapsed = now - p.specialStart;
                    if (elapsed >= p.specialDuration) {
                        const normals = this.particlesData.filter(p2 => !p2.isSpecial);
                        if (normals.length) {
                            const target = normals[Math.floor(Math.random() * normals.length)];
                            target.isSpecial = true;
                            target.specialStart = now;
                            target.specialDuration = this.specialDurationMin + Math.random() * (this.specialDurationMax - this.specialDurationMin);
                            delete target.phase;
                            delete target.speed;
                        }
                        p.isSpecial = false;
                        p.phase = Math.random() * 2 * Math.PI;
                        p.speed = this.flickerSpeedMin + Math.random() * (this.flickerSpeedMax - this.flickerSpeedMin);
                        delete p.specialStart;
                        delete p.specialDuration;
                    }
                }
            }
        },

        updateHideAnimation(now) {
            if (now >= this.nextHideEventTime) {
                this.particlesData.forEach(p => p.hidden = false);
                const total = this.particlesData.length;
                const hideCount = Math.floor(total * this.hidePercent / 100);
                if (hideCount > 0) {
                    const indices = Array.from({ length: total }, (_, i) => i);
                    for (let i = indices.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1));
                        [indices[i], indices[j]] = [indices[j], indices[i]];
                    }
                    indices.slice(0, hideCount).forEach(idx => this.particlesData[idx].hidden = true);
                }
                const hideDuration = this.hideDurationMin + Math.random() * (this.hideDurationMax - this.hideDurationMin);
                this.hideUntilTime = now + hideDuration;
                const nextInterval = this.hideIntervalMin + Math.random() * (this.hideIntervalMax - this.hideIntervalMin);
                this.nextHideEventTime = now + hideDuration + nextInterval;
            }
            if (this.hideUntilTime > 0 && now >= this.hideUntilTime) {
                this.particlesData.forEach(p => p.hidden = false);
                this.hideUntilTime = 0;
            }
        },

        draw(ctx, points, mouse, globalTime, delta, w, h) {
            ctx.clearRect(0, 0, w, h);
            const now = performance.now();
            this.updateSpecialParticles(now);
            this.updateHideAnimation(now);

            for (let p of this.particlesData) {
                if (p.hidden) continue;

                if (p.isSpecial) {
    // Отрисовка плюсика для особых частиц
    ctx.save();
    ctx.strokeStyle = `rgb(${this.specialRGB.r}, ${this.specialRGB.g}, ${this.specialRGB.b})`;
    ctx.lineWidth = 2;
    const centerX = p.x + p.size / 2;
    const centerY = p.y + p.size / 2;
    const crossSize = 8;  // размер плюсика 8px
    const offset = crossSize / 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY - offset);
    ctx.lineTo(centerX, centerY + offset);
    ctx.moveTo(centerX - offset, centerY);
    ctx.lineTo(centerX + offset, centerY);
    ctx.stroke();
    ctx.restore();
} else {
                    // Обычные мерцающие частицы (квадраты)
                    const factor = 0.5 + 0.5 * Math.sin(globalTime * p.speed + p.phase);
                    const alpha = this.alphaMin + (this.alphaMax - this.alphaMin) * factor;
                    ctx.fillStyle = `rgba(${this.whiteRGB.r}, ${this.whiteRGB.g}, ${this.whiteRGB.b}, ${alpha})`;
                    const radiusFactor = 0.5 + 0.5 * Math.sin(globalTime * p.radiusSpeed + p.radiusPhase);
                    let curRad = Math.min(p.radiusBase + p.radiusAmp * radiusFactor, p.size / 2);
                    if (curRad < 0) curRad = 0;
                    this.roundedRect(ctx, p.x, p.y, p.size, p.size, curRad);
                    ctx.fill();
                }
            }
        }
    };
    effectGlow.initColors();

    // ---------- ЭФФЕКТ 3: ТЯГА (чёрный фон, динамические точки) ----------
    const effectFlow = {
        drag: 0.92,
        ease: 0.2,
        thicknessSq: Math.pow(120, 2),
        particleSize: 2,
        flowData: [],

        rebuildFromPoints(points) {
            this.flowData = points.map(p => ({
                x: p.x, y: p.y,
                ox: p.x, oy: p.y,
                vx: 0, vy: 0
            }));
        },

        onResize(points) {
            this.rebuildFromPoints(points);
        },

        draw(ctx, points, mouse, time, delta, w, h) {
            // Убираем чёрную заливку, делаем фон прозрачным
            ctx.clearRect(0, 0, w, h);
            for (let p of this.flowData) {
                const dx = mouse.x - p.x;
                const dy = mouse.y - p.y;
                const distSq = dx*dx + dy*dy;
                if (distSq < this.thicknessSq && distSq > 0.01) {
                    const force = -this.thicknessSq / distSq;
                    p.vx += force * dx * 0.01;
                    p.vy += force * dy * 0.01;
                }
                p.x += (p.vx *= this.drag) + (p.ox - p.x) * this.ease;
                p.y += (p.vy *= this.drag) + (p.oy - p.y) * this.ease;
            }
            ctx.fillStyle = `rgb(220, 220, 220)`;
            for (let p of this.flowData) {
                ctx.fillRect(
                    Math.round(p.x) - this.particleSize/2,
                    Math.round(p.y) - this.particleSize/2,
                    this.particleSize, this.particleSize
                );
            }
        }
    };

    // ---------- ПОДКЛЮЧЕНИЕ ВНЕШНИХ ВКЛАДОК ----------
    function bindExternalTabs() {
        const tabLinks = document.querySelectorAll('.tab-link');
        if (!tabLinks.length) {
            console.warn('Не найдены элементы .tab-link — эффекты не будут переключаться');
            return;
        }

        // Функция переключения эффекта по значению data-tab
        const switchEffectByTab = (tabId) => {
            let newEffect = null;
            if (tabId === 'analytics') {
                newEffect = effectSquares;
            } else if (tabId === 'architecture') {
                newEffect = effectFlow;   
            } else if (tabId === 'admin') {
                newEffect = effectGlow;   
            }
            if (newEffect && newEffect !== activeEffect) {
                activeEffect = newEffect;
                if (activeEffect.onResize) {
                    activeEffect.onResize(gridPoints, canvasW, canvasH);
                }
                // Принудительная перерисовка
                if (activeEffect.draw) {
                    activeEffect.draw(ctx, gridPoints, { x: mouseX, y: mouseY }, globalTime, 0, canvasW, canvasH);
                }
            }
        };

        // Навешиваем обработчики на каждую вкладку
        tabLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                // Не мешаем существующей логике (она же может переключать контент)
                // Просто дополнительно меняем эффект
                const tabId = link.getAttribute('data-tab');
                if (tabId) {
                    switchEffectByTab(tabId);
                }
            });
        });

        // Определяем активную вкладку при старте и запускаем соответствующий эффект
        const activeTab = document.querySelector('.tab-link.active');
        if (activeTab) {
            const startTabId = activeTab.getAttribute('data-tab');
            if (startTabId) switchEffectByTab(startTabId);
        } else {
            // Если нет активной, по умолчанию ставим analytics
            switchEffectByTab('analytics');
        }
    }

    // ---------- ГЛОБАЛЬНАЯ ФУНКЦИЯ ДЛЯ ВНЕШНЕГО ПЕРЕКЛЮЧЕНИЯ (из scripts.js) ----------
    window.switchCanvasEffectByTab = function(tabId) {
        let newEffect = null;
        if (tabId === 'analytics') {
            newEffect = effectSquares;
        } else if (tabId === 'architecture') {
            newEffect = effectFlow;
        } else if (tabId === 'admin') {
            newEffect = effectGlow;
        }
        if (newEffect && newEffect !== activeEffect) {
            activeEffect = newEffect;
            if (activeEffect.onResize) {
                activeEffect.onResize(gridPoints, canvasW, canvasH);
            }
            if (activeEffect.draw) {
                activeEffect.draw(ctx, gridPoints, { x: mouseX, y: mouseY }, globalTime, 0, canvasW, canvasH);
            }
        }
    };

    // ---------- ИНИЦИАЛИЗАЦИЯ ----------
    function init() {
        canvas.style.position = 'fixed';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.display = 'block';
        canvas.style.zIndex = '0';
        canvas.style.pointerEvents = 'auto';

        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseout', handleMouseOut);
        bindExternalTabs();
        animate(0);
    }

    init();
}