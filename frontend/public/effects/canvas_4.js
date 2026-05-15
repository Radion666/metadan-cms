function effect4(canvas) {
  // Проверка canvas
  if (!canvas || !(canvas instanceof HTMLCanvasElement)) {
    console.error('Invalid canvas element provided');
    return;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    console.error('Could not get canvas context');
    return;
  }

  // Стилизация canvas
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';

  const elements = [];
  const presets = {
    circle: function(x, y, s, dx, dy) {
      return {
        x: x, y: y,
        r: 10 * s,
        w: 2 * s,
        dx: dx || 0,
        dy: dy || 0,
        draw: function(ctx, t) {
          // Убрал изменение прозрачности для устранения мерцания
          ctx.beginPath();
          ctx.arc(
            this.x + Math.sin(t * 0.001 + x) * 5,
            this.y + Math.cos(t * 0.001 + y) * 5,
            this.r,
            0,
            Math.PI * 2
          );
          ctx.lineWidth = this.w;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'; // Фиксированная прозрачность
          ctx.stroke();
        }
      };
    },
    cross: function(x, y, s, dx, dy) {
      return {
        x: x, y: y,
        size: 15 * s,
        w: 1.5 * s,
        dx: dx || 0,
        dy: dy || 0,
        draw: function(ctx, t) {
          const angle = t * 0.0003;
          ctx.save();
          ctx.translate(
            this.x + Math.sin(t * 0.0007) * 3,
            this.y + Math.cos(t * 0.0008) * 3
          );
          ctx.rotate(angle);
          
          ctx.beginPath();
          ctx.moveTo(-this.size/2, -this.size/2);
          ctx.lineTo(this.size/2, this.size/2);
          ctx.moveTo(this.size/2, -this.size/2);
          ctx.lineTo(-this.size/2, this.size/2);
          ctx.lineWidth = this.w;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'; // Фиксированная прозрачность
          ctx.stroke();
          
          ctx.restore();
        }
      };
    }
  };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    initElements();
  }

  function initElements() {
    elements.length = 0;
    const cols = Math.floor(canvas.width / 60);
    const rows = Math.floor(canvas.height / 60);
    
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        if (Math.random() > 0.85) {
          const type = Math.random() > 0.5 ? 'circle' : 'cross';
          const size = 0.4 + Math.random() * 0.6;
          const dx = (Math.random() - 0.5) * 0.1;
          const dy = (Math.random() - 0.5) * 0.1;
          
          elements.push(presets[type](
            x * (canvas.width / cols),
            y * (canvas.height / rows),
            size,
            dx,
            dy
          ));
        }
      }
    }
  }

  let animationId;
  function animate(t) {
     if (!canvas.isActive) {
        animId = requestAnimationFrame(animate);
        return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Рисуем сначала все кружки, потом все крестики
    elements.forEach(el => {
      if (el.r) el.draw(ctx, t); // Кружки
    });
    
    elements.forEach(el => {
      if (el.size) el.draw(ctx, t); // Крестики
    });
    
    animationId = requestAnimationFrame(animate);
  }

  window.addEventListener('resize', resize);
  resize();
  animate(0);

  return {
    destroy: function() {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    }
  };
}