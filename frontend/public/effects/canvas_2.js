function effect2(canvas) {
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const randomRange = (min, max) => Math.random() * (max - min) + min;
    const numberOfLines = 20;
    const mainColor = '#e6cf01';          // ваш основной цвет
    const mainColorPercentage = 25;       // процент линий с этим цветом (0–100)
    const lineDataArr = [];
    const angle = 130 * Math.PI / 180; // угол поворота
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // Функция поворота точки (x, y) относительно центра (cx, cy)
    function rotatePoint(x, y, cx, cy) {
    const dx = x - cx;
    const dy = y - cy;
    // Отражаем по горизонтали: умножаем dx на -1
    const dxReflected = -dx;
    const dyReflected = -dy;
    return {
        x: cx + dxReflected * cosA - dy * sinA,
        y: cy + dxReflected * sinA + dy * cosA
    };
}

    // Инициализация линий (в исходной, неповёрнутой системе координат)
    for (let i = 0; i < numberOfLines; i++) {
        // Старт на левой границе, конец на правой (как в оригинале)
        const startX = randomRange(-50, 0);
        const startY = randomRange(0, canvas.height);
        const endX = randomRange(canvas.width, canvas.width + 50);
        const endY = randomRange(0, canvas.height);

        lineDataArr.push({
            counter: randomRange(1, 500),
            startX, startY,
            endX, endY,
            sin: randomRange(50, 150),
            cos: randomRange(50, 150),
            pointX: randomRange(canvas.width * 0.3, canvas.width * 0.7),
            centerX: randomRange(canvas.width * 0.4, canvas.width * 0.6),
            centerY: randomRange(canvas.height * 0.3, canvas.height * 0.7),
            color: (Math.random() * 100 < mainColorPercentage) 
                ? mainColor 
                : `rgba(255, 255, 255, ${randomRange(0.3, 0.7)})`,
            width: randomRange(0.5, 1.5)
        });
    }

    function drawLine(path) {
        const ampl = 50;
        const current = {
            x: ampl * Math.sin(path.counter / path.sin),
            y: ampl * Math.cos(path.counter / path.cos)
        };

        // Исходные координаты Безье (без поворота)
        const start = { x: path.startX, y: path.startY };
        const cp1 = { x: path.pointX, y: current.y * 1.5 };
        const cp2 = {
            x: current.x / 10 + path.centerX,
            y: current.y / 5 + path.centerY
        };
        const end = { x: path.endX, y: path.endY };

        // Поворачиваем все точки относительно центра холста
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        const rotatedStart = rotatePoint(start.x, start.y, cx, cy);
        const rotatedCp1 = rotatePoint(cp1.x, cp1.y, cx, cy);
        const rotatedCp2 = rotatePoint(cp2.x, cp2.y, cx, cy);
        const rotatedEnd = rotatePoint(end.x, end.y, cx, cy);

        ctx.beginPath();
        ctx.moveTo(rotatedStart.x, rotatedStart.y);
        ctx.bezierCurveTo(
            rotatedCp1.x, rotatedCp1.y,
            rotatedCp2.x, rotatedCp2.y,
            rotatedEnd.x, rotatedEnd.y
        );

        ctx.strokeStyle = path.color;
        ctx.lineWidth = path.width;
        ctx.stroke();

        path.counter += 0.5;
    }

    function animate() {
         if (!canvas.isActive) {
        animId = requestAnimationFrame(animate);
        return;
    }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < numberOfLines; i++) {
            drawLine(lineDataArr[i]);
        }
        requestAnimationFrame(animate);
    }

    animate();

    window.addEventListener('resize', () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        // При изменении размера окна просто пересоздаём линии
        lineDataArr.length = 0;
        for (let i = 0; i < numberOfLines; i++) {
            lineDataArr.push({
                counter: randomRange(1, 500),
                startX: randomRange(-50, 0),
                startY: randomRange(0, canvas.height),
                endX: randomRange(canvas.width, canvas.width + 50),
                endY: randomRange(0, canvas.height),
                sin: randomRange(50, 150),
                cos: randomRange(50, 150),
                pointX: randomRange(canvas.width * 0.3, canvas.width * 0.7),
                centerX: randomRange(canvas.width * 0.4, canvas.width * 0.6),
                centerY: randomRange(canvas.height * 0.3, canvas.height * 0.7),
                color: `rgba(255, 255, 255, ${randomRange(0.3, 0.7)})`,
                width: randomRange(0.5, 1.5)
            });
        }
    });
}