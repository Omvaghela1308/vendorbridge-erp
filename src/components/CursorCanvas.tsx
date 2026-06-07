import React, { useEffect, useRef } from 'react';

export const CursorCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Mouse coordinates
    const mouse = {
      x: -1000,
      y: -1000,
      active: false,
      radius: 120 // Interaction radius
    };

    // Particle definitions
    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      alpha: number;
      decay: number;
      isTrail: boolean;
    }

    const particles: Particle[] = [];
    const maxBackgroundParticles = 8;

    // Initialize slow background floating particles
    for (let i = 0; i < maxBackgroundParticles; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        radius: Math.random() * 2 + 0.8,
        alpha: Math.random() * 0.2 + 0.08,
        decay: 0,
        isTrail: false
      });
    }

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;

      // Spawn bubble trail particle with reduced probability for a light effect
      if (Math.random() < 0.25) {
        particles.push({
          x: mouse.x + (Math.random() - 0.5) * 4,
          y: mouse.y + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -Math.random() * 0.8 - 0.2, // Light upward drift
          radius: Math.random() * 4 + 2, // Smaller size: 2px to 6px
          alpha: 0.45, // Softer alpha
          decay: Math.random() * 0.015 + 0.01, // Quick fade
          isTrail: true
        });
      }
    };

    const handleMouseLeave = () => {
      mouse.active = false;
      mouse.x = -1000;
      mouse.y = -1000;
    };

    const handleMouseDown = (e: MouseEvent) => {
      const clickX = e.clientX;
      const clickY = e.clientY;
      // Burst of bubbles expanding outwards (fewer particles for a lighter effect)
      for (let i = 0; i < 12; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3.2 + 1.2;
        particles.push({
          x: clickX,
          y: clickY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.3,
          radius: Math.random() * 4 + 1.5, // Smaller burst radius
          alpha: 0.6, // Transparent look
          decay: Math.random() * 0.025 + 0.015, // Fades quickly
          isTrail: true
        });
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('mousedown', handleMouseDown, true); // Use capture phase to catch all clicks

    // Render loop
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Check active theme selector dynamically
      const isDark = document.documentElement.classList.contains('dark');
      
      // Update mix blend mode and opacity via direct Ref to avoid React re-renders
      if (canvas) {
        canvas.style.mixBlendMode = isDark ? 'screen' : 'normal';
        canvas.style.opacity = isDark ? '0.65' : '0.5'; // Soft overlay effect to reduce intensity
      }

      // 1. Draw glowing orb under cursor
      if (mouse.active) {
        const gradient = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          mouse.radius
        );
        
        if (isDark) {
          gradient.addColorStop(0, 'rgba(230, 226, 201, 0.22)'); // Sand/Cream glow center
          gradient.addColorStop(0.5, 'rgba(79, 132, 123, 0.12)'); // Sage Teal glow outer
          gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          gradient.addColorStop(0, 'rgba(148, 163, 184, 0.12)'); // Slate Grey center
          gradient.addColorStop(0.5, 'rgba(100, 116, 139, 0.04)'); // Slate Grey outer
          gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, mouse.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update and draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        if (p.isTrail) {
          // Update trail bubble with friction and upward float
          p.vx *= 0.97;
          p.vy *= 0.97;
          p.vy -= 0.05; // upward float buoyancy
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= p.decay;

          // Remove faded trail particles
          if (p.alpha <= 0) {
            particles.splice(i, 1);
            continue;
          }

          // Draw hollow glossy bubble
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          
          if (isDark) {
            const colorStr = p.radius > 4 
              ? '230, 226, 201' // Sand/Cream
              : '79, 132, 123'; // Sage Teal
            ctx.fillStyle = `rgba(${colorStr}, ${p.alpha * 0.08})`; // Softer fill
            ctx.strokeStyle = `rgba(${colorStr}, ${p.alpha * 0.45})`; // Softer outline
          } else {
            ctx.fillStyle = `rgba(148, 163, 184, ${p.alpha * 0.05})`; // Very soft fill
            ctx.strokeStyle = `rgba(148, 163, 184, ${p.alpha * 0.4})`; // Soft outline
          }
          ctx.lineWidth = 0.8;
          ctx.fill();
          ctx.stroke();

          // Draw a glossy highlight in the upper-left of the bubble
          if (p.radius > 2) {
            ctx.beginPath();
            ctx.arc(p.x - p.radius * 0.3, p.y - p.radius * 0.3, p.radius * 0.2, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * 0.35})`; // Softer reflection
            ctx.fill();
          }
        } else {
          // Update background particle
          p.x += p.vx;
          p.y += p.vy;

          // Wrap around screen edges
          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;

          // Attract slightly towards mouse
          if (mouse.active) {
            const dx = mouse.x - p.x;
            const dy = mouse.y - p.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < mouse.radius) {
              const force = (mouse.radius - dist) / mouse.radius;
              p.x += (dx / dist) * force * 0.5;
              p.y += (dy / dist) * force * 0.5;
            }
          }

          // Draw background particle
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          
          // Dynamic nodes styling
          ctx.fillStyle = isDark
            ? `rgba(230, 226, 201, ${p.alpha * 0.4})` // Softer Sand/Cream nodes
            : `rgba(148, 163, 184, ${p.alpha * 0.35})`; // Soft Slate Grey nodes
          ctx.fill();
        }
      }

      // Draw mesh connection lines between nearby background particles and to the mouse
      for (let i = 0; i < particles.length; i++) {
        const p1 = particles[i];

        if (p1.isTrail) {
          // Draw a very soft line from the trail bubble back to the mouse
          if (mouse.active) {
            const dx = mouse.x - p1.x;
            const dy = mouse.y - p1.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 80) {
              const alpha = (1.0 - dist / 80) * p1.alpha * 0.08;
              ctx.beginPath();
              ctx.moveTo(mouse.x, mouse.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.strokeStyle = isDark
                ? `rgba(79, 132, 123, ${alpha})`
                : `rgba(148, 163, 184, ${alpha})`;
              ctx.lineWidth = 0.4;
              ctx.stroke();
            }
          }
          continue; // Don't connect trail particles to background particles
        }

        // Line to mouse (for background particles)
        if (mouse.active) {
          const dx = mouse.x - p1.x;
          const dy = mouse.y - p1.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < mouse.radius) {
            const alpha = (1.0 - dist / mouse.radius) * 0.06;
            ctx.beginPath();
            ctx.moveTo(mouse.x, mouse.y);
            ctx.lineTo(p1.x, p1.y);
            
            ctx.strokeStyle = isDark
              ? `rgba(79, 132, 123, ${alpha})`
              : `rgba(148, 163, 184, ${alpha})`;
            ctx.lineWidth = 0.4;
            ctx.stroke();
          }
        }

        // Lines to other background particles
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          if (p2.isTrail) continue;

          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 100) {
            const alpha = (1.0 - dist / 100) * 0.05;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            
            // Connections between nodes
            ctx.strokeStyle = isDark
              ? `rgba(230, 226, 201, ${alpha * 0.3})` // Softer Sand/Cream lines
              : `rgba(148, 163, 184, ${alpha * 0.18})`; // Soft Slate Grey lines
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('mousedown', handleMouseDown, true);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[9999]"
    />
  );
};
