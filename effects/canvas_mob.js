// effects/canvas_mob.js
function effectMobile(canvas) {
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.isActive = true;

    // Настройки эффекта
    const settings = {
        targetAngle: 180,
        smooth: 0.08,
        ampl: 30,
        numberOfLines: 20,
        mainColor: '#e6cf01',
        mainColorPercentage: 25,
        lineWidthMin: 0.5,
        lineWidthMax: 1.5,
        whiteAlphaMin: 0.3,
        whiteAlphaMax: 0.7
    };

    let currentAngle = settings.targetAngle;
    let lines = [];

    const randomRange = (min, max) => Math.random() * (max - min) + min;
    const degToRad = (deg) => deg * Math.PI / 180;

    function rotatePoint(x, y, cx, cy, angleDeg) {
        const angleRad = degToRad(angleDeg);
        const cosA = Math.cos(angleRad);
        const sinA = Math.sin(angleRad);
        const dx = x - cx;
        const dy = y - cy;
        const dxReflected = -dx;
        const dyReflected = -dy;
        return {
            x: cx + dxReflected * cosA - dy * sinA,
            y: cx + dxReflected * sinA + dy * cosA
        };
    }

    // Генерация случайного цвета на основе текущих настроек
    function generateColor() {
        const useMain = Math.random() * 100 < settings.mainColorPercentage;
        if (useMain) return settings.mainColor;
        const alpha = randomRange(settings.whiteAlphaMin, settings.whiteAlphaMax);
        return `rgba(255, 255, 255, ${alpha})`;
    }

    // Обновление цветов всех существующих линий (без изменения геометрии)
    function updateColors() {
        for (const line of lines) {
            line.color = generateColor();
        }
    }

    // Инициализация линий (только один раз при старте или ресайзе)
    function initLines() {
        lines = [];
        for (let i = 0; i < settings.numberOfLines; i++) {
            const startX = randomRange(-50, 0);
            const startY = randomRange(0, canvas.height);
            const endX = randomRange(canvas.width, canvas.width + 50);
            const endY = randomRange(0, canvas.height);

            const color = generateColor();

            lines.push({
                counter: randomRange(1, 500),
                startX, startY,
                endX, endY,
                sin: randomRange(50, 150),
                cos: randomRange(50, 150),
                pointX: randomRange(canvas.width * 0.3, canvas.width * 0.7),
                centerX: randomRange(canvas.width * 0.4, canvas.width * 0.6),
                centerY: randomRange(canvas.height * 0.3, canvas.height * 0.7),
                color: color,
                width: randomRange(settings.lineWidthMin, settings.lineWidthMax)
            });
        }
    }

    function drawLine(line, currentAngleDeg) {
        const ampl = settings.ampl;
        const current = {
            x: ampl * Math.sin(line.counter / line.sin),
            y: ampl * Math.cos(line.counter / line.cos)
        };

        const start = { x: line.startX, y: line.startY };
        const cp1 = { x: line.pointX, y: current.y * 1.5 };
        const cp2 = {
            x: current.x / 10 + line.centerX,
            y: current.y / 5 + line.centerY
        };
        const end = { x: line.endX, y: line.endY };

        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        const rotatedStart = rotatePoint(start.x, start.y, cx, cy, currentAngleDeg);
        const rotatedCp1 = rotatePoint(cp1.x, cp1.y, cx, cy, currentAngleDeg);
        const rotatedCp2 = rotatePoint(cp2.x, cp2.y, cx, cy, currentAngleDeg);
        const rotatedEnd = rotatePoint(end.x, end.y, cx, cy, currentAngleDeg);

        ctx.beginPath();
        ctx.moveTo(rotatedStart.x, rotatedStart.y);
        ctx.bezierCurveTo(
            rotatedCp1.x, rotatedCp1.y,
            rotatedCp2.x, rotatedCp2.y,
            rotatedEnd.x, rotatedEnd.y
        );

        ctx.strokeStyle = line.color;
        ctx.lineWidth = line.width;
        ctx.stroke();

        line.counter += 0.5;
    }

    function animate() {
        if (!canvas.isActive) {
            requestAnimationFrame(animate);
            return;
        }

        currentAngle += (settings.targetAngle - currentAngle) * settings.smooth;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const line of lines) {
            drawLine(line, currentAngle);
        }
        requestAnimationFrame(animate);
    }

    function handleResize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        initLines(); // при ресайзе всё равно нужно перестроить геометрию
    }

    // Стартовая инициализация
    initLines();
    animate();
    window.addEventListener('resize', handleResize);

    // Функция обновления настроек – меняются только цвета линий
    return function regenerate(newSettings = null) {
        if (newSettings) {
            Object.assign(settings, newSettings);
        }
        // Не пересоздаём линии, только обновляем их цвета
        updateColors();

        // Если нужно изменить количество линий – эту логику можно добавить отдельно,
        // но по просьбе пользователя мы оставляем только смену цветов.
    };
}