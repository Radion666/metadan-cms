function effect3(canvas) {
    if (!canvas) {
        console.error('Canvas element not found');
        return;
    }

    // Если на этом canvas уже запущен эффект — остановим его (чистота при повторных вызовах)
    if (canvas._effect3Frame) {
        cancelAnimationFrame(canvas._effect3Frame);
        window.removeEventListener('resize', canvas._effect3Resize);
        canvas.removeEventListener('mousemove', canvas._effect3MouseMove);
        canvas.removeEventListener('mouseleave', canvas._effect3MouseLeave);
    }

    const ctx = canvas.getContext('2d');

    // ---------- Параметры (ваши оптимальные) ----------
    const PARTICLE_SIZE = 3;               // размер частицы (px)
    const STEP = 66;                        // шаг сетки (px)
    
    // Мерцание (прозрачность)
    const FLICKER_SPEED_MIN = 0.5;
    const FLICKER_SPEED_MAX = 5.0;
    const ALPHA_MIN = 0.1;
    const ALPHA_MAX = 0.4;

    // Особые частицы
    const SPECIAL_COLOR = '#e0ca03';
    const SPECIAL_PERCENT = 5;
    const SPECIAL_DURATION_MIN = 2000;
    const SPECIAL_DURATION_MAX = 5000;

    // Анимация скругления
    const RADIUS_MIN_FACTOR = 0.05;
    const RADIUS_MAX_FACTOR = 0.5;
    const RADIUS_SPEED_MIN = 0.3;
    const RADIUS_SPEED_MAX = 1.5;

    // Эффект затемнения вокруг курсора
    const FOCUS_RADIUS = 0;
    const SHADE_OPACITY = 0.8;

    // Анимация исчезновения частиц
    const HIDE_PERCENT = 15;
    const HIDE_DURATION_MIN = 1000;
    const HIDE_DURATION_MAX = 1500;
    const HIDE_INTERVAL_MIN = 100;
    const HIDE_INTERVAL_MAX = 150;

    // ---------- Состояние ----------
    let particles = [];
    let width, height;
    let lastTimestamp = 0;
    let globalTime = 0; // секунды

    let nextHideEventTime = 0;  // время следующего события исчезновения (мс)
    let hideUntilTime = 0;      // время, до которого частицы скрыты (0 - нет активного скрытия)

    let mouseX = -1000, mouseY = -1000;

    // ---------- Вспомогательные функции ----------
    function roundedRect(ctx, x, y, w, h, r) {
        if (w < 2 * r) r = w / 2;
        if (h < 2 * r) r = h / 2;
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
    }

    function hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : { r: 255, g: 255, b: 255 };
    }

    const whiteRGB = { r: 255, g: 255, b: 255 };
    const specialRGB = hexToRgb(SPECIAL_COLOR);

    // ---------- Создание сетки частиц ----------
    function resizeCanvas() {
        width = canvas.width = canvas.clientWidth;
        height = canvas.height = canvas.clientHeight;

        const cols = Math.ceil(width / STEP);
        const rows = Math.ceil(height / STEP);
        const total = cols * rows;
        particles = [];

        // 5% особых индексов
        const specialCount = Math.floor(total * SPECIAL_PERCENT / 100);
        const specialIndices = new Set();
        while (specialIndices.size < specialCount) {
            specialIndices.add(Math.floor(Math.random() * total));
        }

        let idx = 0;
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const x = col * STEP;
                const y = row * STEP;
                const isSpecial = specialIndices.has(idx);

                // Параметры скругления (общие для всех)
                const radiusBase = PARTICLE_SIZE * (RADIUS_MIN_FACTOR + Math.random() * (RADIUS_MAX_FACTOR - RADIUS_MIN_FACTOR));
                const radiusAmp = PARTICLE_SIZE * (0.05 + Math.random() * 0.15);
                const radiusPhase = Math.random() * 2 * Math.PI;
                const radiusSpeed = RADIUS_SPEED_MIN + Math.random() * (RADIUS_SPEED_MAX - RADIUS_SPEED_MIN);

                const particle = {
                    x, y,
                    size: PARTICLE_SIZE,
                    isSpecial,
                    radiusBase,
                    radiusAmp,
                    radiusPhase,
                    radiusSpeed,
                    hidden: false // для анимации исчезновения
                };

                if (isSpecial) {
                    particle.specialStart = performance.now();
                    particle.specialDuration = SPECIAL_DURATION_MIN + Math.random() * (SPECIAL_DURATION_MAX - SPECIAL_DURATION_MIN);
                } else {
                    // Параметры мерцания
                    particle.phase = Math.random() * 2 * Math.PI;
                    particle.speed = FLICKER_SPEED_MIN + Math.random() * (FLICKER_SPEED_MAX - FLICKER_SPEED_MIN);
                }

                particles.push(particle);
                idx++;
            }
        }
    }

    // ---------- Обновление особых частиц (передача цвета) ----------
    function updateSpecialParticles(now) {
        const specials = particles.filter(p => p.isSpecial);
        for (let i = specials.length - 1; i >= 0; i--) {
            const p = specials[i];
            const elapsed = now - p.specialStart;

            if (elapsed >= p.specialDuration) {
                // Передаём цвет другой обычной частице
                const nonSpecials = particles.filter(p => !p.isSpecial);
                if (nonSpecials.length > 0) {
                    const target = nonSpecials[Math.floor(Math.random() * nonSpecials.length)];
                    target.isSpecial = true;
                    target.specialStart = now;
                    target.specialDuration = SPECIAL_DURATION_MIN + Math.random() * (SPECIAL_DURATION_MAX - SPECIAL_DURATION_MIN);
                    delete target.phase;
                    delete target.speed;
                }
                // Текущая становится обычной и начинает мерцать
                p.isSpecial = false;
                p.phase = Math.random() * 2 * Math.PI;
                p.speed = FLICKER_SPEED_MIN + Math.random() * (FLICKER_SPEED_MAX - FLICKER_SPEED_MIN);
                delete p.specialStart;
                delete p.specialDuration;
            }
        }
    }

    // ---------- Обновление анимации исчезновения ----------
    function updateHideAnimation(now) {
        // Проверяем, не пора ли начать новое событие
        if (now >= nextHideEventTime) {
            // Сначала делаем все частицы видимыми (сбрасываем скрытие)
            particles.forEach(p => p.hidden = false);

            // Выбираем случайные HIDE_PERCENT% частиц
            const total = particles.length;
            const hideCount = Math.floor(total * HIDE_PERCENT / 100);
            if (hideCount > 0) {
                // Перемешиваем индексы и берём первые hideCount
                const indices = Array.from({ length: total }, (_, i) => i);
                for (let i = indices.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [indices[i], indices[j]] = [indices[j], indices[i]];
                }
                const selectedIndices = indices.slice(0, hideCount);
                selectedIndices.forEach(idx => particles[idx].hidden = true);
            }

            // Задаём длительность скрытия
            const hideDuration = HIDE_DURATION_MIN + Math.random() * (HIDE_DURATION_MAX - HIDE_DURATION_MIN);
            hideUntilTime = now + hideDuration;

            // Планируем следующее событие
            const nextInterval = HIDE_INTERVAL_MIN + Math.random() * (HIDE_INTERVAL_MAX - HIDE_INTERVAL_MIN);
            nextHideEventTime = now + hideDuration + nextInterval;
        }

        // Если текущее время больше hideUntilTime, то скрытие заканчивается
        if (hideUntilTime > 0 && now >= hideUntilTime) {
            particles.forEach(p => p.hidden = false);
            hideUntilTime = 0;
        }
    }

    // ---------- Отрисовка частиц ----------
    function drawParticles() {
        for (let p of particles) {
            if (p.hidden) continue;

            if (p.isSpecial) {
                ctx.fillStyle = `rgb(${specialRGB.r}, ${specialRGB.g}, ${specialRGB.b})`;
            } else {
                const factor = 0.5 + 0.5 * Math.sin(globalTime * p.speed + p.phase);
                const alpha = ALPHA_MIN + (ALPHA_MAX - ALPHA_MIN) * factor;
                ctx.fillStyle = `rgba(${whiteRGB.r}, ${whiteRGB.g}, ${whiteRGB.b}, ${alpha})`;
            }

            const radiusFactor = 0.5 + 0.5 * Math.sin(globalTime * p.radiusSpeed + p.radiusPhase);
            const currentRadius = Math.min(p.radiusBase + p.radiusAmp * radiusFactor, p.size / 2);

            roundedRect(ctx, p.x, p.y, p.size, p.size, currentRadius);
            ctx.fill();
        }
    }

    // ---------- Отрисовка затемнения под курсором ----------
    function drawFocus() {
        if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;

        const gradient = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, FOCUS_RADIUS);
        gradient.addColorStop(0, `rgba(0, 0, 0, ${SHADE_OPACITY})`);
        gradient.addColorStop(0.7, `rgba(0, 0, 0, ${SHADE_OPACITY * 0.3})`);
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(mouseX, mouseY, FOCUS_RADIUS, 0, 2 * Math.PI);
        ctx.fill();
    }

    // ---------- Полная отрисовка ----------
    function draw() {
        ctx.clearRect(0, 0, width, height);
        drawParticles();
        drawFocus();
    }

    // ---------- Анимационный цикл ----------
    function animate(timestamp) {
         if (!canvas.isActive) {
        animId = requestAnimationFrame(animate);
        return;
    }
        canvas._effect3Frame = requestAnimationFrame(animate);

        if (lastTimestamp === 0) {
            lastTimestamp = timestamp;
        } else {
            const deltaSec = (timestamp - lastTimestamp) / 1000;
            globalTime += deltaSec;
            lastTimestamp = timestamp;
        }

        const now = performance.now();

        updateSpecialParticles(now);
        updateHideAnimation(now);
        draw();
    }

    // ---------- Обработчики мыши ----------
    function onMouseMove(e) {
        const rect = canvas.getBoundingClientRect();
        mouseX = e.clientX - rect.left;
        mouseY = e.clientY - rect.top;
    }

    function onMouseLeave() {
        mouseX = -1000;
        mouseY = -1000;
    }

    // ---------- Подписка на события (с сохранением ссылок для отписки) ----------
    const boundResize = () => {
        resizeCanvas();
        lastTimestamp = 0;
        globalTime = 0;
        nextHideEventTime = performance.now() + HIDE_INTERVAL_MIN + Math.random() * (HIDE_INTERVAL_MAX - HIDE_INTERVAL_MIN);
        hideUntilTime = 0;
    };

    window.addEventListener('resize', boundResize);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseleave', onMouseLeave);

    // Сохраняем ссылки на обработчики, чтобы при повторном вызове можно было их удалить
    canvas._effect3Resize = boundResize;
    canvas._effect3MouseMove = onMouseMove;
    canvas._effect3MouseLeave = onMouseLeave;

    // Инициализация
    resizeCanvas();
    nextHideEventTime = performance.now() + HIDE_INTERVAL_MIN + Math.random() * (HIDE_INTERVAL_MAX - HIDE_INTERVAL_MIN);
    hideUntilTime = 0;

    // Запуск анимации
    canvas._effect3Frame = requestAnimationFrame(animate);
}