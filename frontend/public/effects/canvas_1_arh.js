// effects/canvas_1_squares.js
function effect1(canvas) {
    const ctx = canvas.getContext('2d');
    const size = 66;               // размер квадрата
    const baseColor = '#676767';
    const borderColor = '#676767';
    const bgColor = getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim() ||'#CDE003';

    console.log(bgColor )
    const influenceRadius = 150;
    const maxSizeReduction = 0.3;
    const influenceRadiusSq = influenceRadius * influenceRadius;
    const limitRadius = influenceRadius * 1.5;
    const limitRadiusSq = limitRadius * limitRadius;

    // Базовый и максимальный радиус скругления
    const baseRadius = 3;
    const maxRadius = 8;

    let mouseX = -1000, mouseY = -1000;
    let lastMouseX = -1000, lastMouseY = -1000;
    let cols = 0, rows = 0;
    let step = size;               // шаг сетки
    let centersX = [], centersY = [];
    let lastWidth = 0, lastHeight = 0;


    // Вспомогательная функция для добавления скруглённого прямоугольника в Path2D
    function addRoundedRect(path, x, y, w, h, r) {
        if (r <= 0) {
            path.rect(x, y, w, h);
            return;
        }
        // Ограничиваем радиус, чтобы он не превышал половину стороны
        r = Math.min(r, w / 2, h / 2);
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
    }

    function computeGrid() {
        cols = Math.ceil(canvas.width / step) + 1;
        rows = Math.ceil(canvas.height / step) + 1;

        centersX = [];
        centersY = [];
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                centersX.push(col * step);
                centersY.push(row * step);
            }
        }
    }

    function drawFrame() {
        if (canvas.width !== lastWidth || canvas.height !== lastHeight) {
            lastWidth = canvas.width;
            lastHeight = canvas.height;
            canvas.width = lastWidth;
            canvas.height = lastHeight;
            computeGrid();
        }

        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const staticPath = new Path2D();
        const interactivePath = new Path2D();
        const len = centersX.length;

        for (let i = 0; i < len; i++) {
            const cx = centersX[i];
            const cy = centersY[i];
            const dx = cx - mouseX;
            const dy = cy - mouseY;
            const distSq = dx * dx + dy * dy;

            if (distSq >= limitRadiusSq) {
                // Статический квадрат — фиксированный размер и скругление
                const half = size / 2;
                const x = cx - half;
                const y = cy - half;
                addRoundedRect(staticPath, x, y, size, size, baseRadius);
            } else {
                // Интерактивный квадрат — размер и скругление зависят от расстояния
                const distance = Math.sqrt(distSq);
                let currentSize;
                let currentRadius = baseRadius;

                if (distance < influenceRadius) {
                    const t = distance / influenceRadius;
                    currentSize = size * (1 - maxSizeReduction * (1 - t));
                    // Интерполяция радиуса от maxRadius (в центре) до baseRadius (на границе influenceRadius)
                    const radiusT = 1 - t;
                    currentRadius = baseRadius + (maxRadius - baseRadius) * radiusT;
                } else {
                    currentSize = size;
                    currentRadius = baseRadius;
                }

                const halfCurr = currentSize / 2;
                const x = cx - halfCurr;
                const y = cy - halfCurr;
                addRoundedRect(interactivePath, x, y, currentSize, currentSize, currentRadius);
            }
        }

        // Вырезаем все квадраты из фона
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fill(staticPath);
        ctx.fill(interactivePath);
        ctx.globalCompositeOperation = 'source-over';
    }

    let animationId = null;
    function animate() {
        if (!canvas.isActive) {
        animId = requestAnimationFrame(animate);
        return;
    }
        if (mouseX !== lastMouseX || mouseY !== lastMouseY) {
            lastMouseX = mouseX;
            lastMouseY = mouseY;
            drawFrame();
        }
        animationId = requestAnimationFrame(animate);
    }

    function handleMouseMove(e) {
         if (!canvas.isActive) return;
        mouseX = e.clientX;
        mouseY = e.clientY;
    }

    function handleMouseOut() {
        mouseX = -1000;
        mouseY = -1000;
    }

    function handleResize() {
        lastMouseX = lastMouseY = -1001;
        lastWidth = 0;
        lastHeight = 0;
    }

    function init() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        window.addEventListener('resize', handleResize);
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseout', handleMouseOut);
        animate();
    }

    init();
}