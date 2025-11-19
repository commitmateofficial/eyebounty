// Canvas animation utilities for the landing page hero
// This file is a direct adaptation of the provided canvas code into a TS-friendly module.

let ctx: CanvasRenderingContext2D & { running?: boolean; frame?: number } | null = null;
let phaseValue = 0;
let pos: { x?: number; y?: number } = {};
let lines: Line[] = [];

const E = {
  debug: true,
  friction: 0.5,
  trails: 80,
  size: 50,
  dampening: 0.025,
  tension: 0.99,
};

class Oscillator {
  phase: number;
  offset: number;
  frequency: number;
  amplitude: number;

  constructor(opts: { phase?: number; offset?: number; frequency?: number; amplitude?: number } = {}) {
    this.phase = opts.phase || 0;
    this.offset = opts.offset || 0;
    this.frequency = opts.frequency ?? 0.001;
    this.amplitude = opts.amplitude ?? 1;
  }

  update() {
    this.phase += this.frequency;
    phaseValue = this.offset + Math.sin(this.phase) * this.amplitude;
    return phaseValue;
  }

  value() {
    return phaseValue;
  }
}

class Node {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
}

class Line {
  spring: number;
  friction: number;
  nodes: Node[] = [];

  constructor(opts: { spring: number }) {
    this.spring = opts.spring + 0.1 * Math.random() - 0.05;
    this.friction = E.friction + 0.01 * Math.random() - 0.005;

    for (let i = 0; i < E.size; i++) {
      const t = new Node();
      t.x = pos.x ?? 0;
      t.y = pos.y ?? 0;
      this.nodes.push(t);
    }
  }

  update() {
    let e = this.spring;
    let t = this.nodes[0];

    if (pos.x != null && pos.y != null) {
      t.vx += (pos.x - t.x) * e;
      t.vy += (pos.y - t.y) * e;
    }

    for (let i = 0, a = this.nodes.length; i < a; i++) {
      t = this.nodes[i];
      if (i > 0) {
        const n = this.nodes[i - 1];
        t.vx += (n.x - t.x) * e;
        t.vy += (n.y - t.y) * e;
        t.vx += n.vx * E.dampening;
        t.vy += n.vy * E.dampening;
      }
      t.vx *= this.friction;
      t.vy *= this.friction;
      t.x += t.vx;
      t.y += t.vy;
      e *= E.tension;
    }
  }

  draw() {
    if (!ctx || this.nodes.length < 2) return;

    let e: Node;
    let t: Node;
    let n = this.nodes[0].x;
    let i = this.nodes[0].y;

    ctx.beginPath();
    ctx.moveTo(n, i);

    let a = 1;
    const o = this.nodes.length - 2;
    for (; a < o; a++) {
      e = this.nodes[a];
      t = this.nodes[a + 1];
      n = 0.5 * (e.x + t.x);
      i = 0.5 * (e.y + t.y);
      ctx.quadraticCurveTo(e.x, e.y, n, i);
    }

    e = this.nodes[a];
    t = this.nodes[a + 1];
    ctx.quadraticCurveTo(e.x, e.y, t.x, t.y);
    ctx.stroke();
    ctx.closePath();
  }
}

let oscillator: Oscillator | null = null;

function handlePointerMove(ev: MouseEvent | TouchEvent) {
  function createLines() {
    lines = [];
    for (let i = 0; i < E.trails; i++) {
      lines.push(new Line({ spring: 0.45 + (i / E.trails) * 0.025 }));
    }
  }

  function updatePos(e: MouseEvent | TouchEvent) {
    if ("touches" in e) {
      if (e.touches.length === 0) return;
      pos.x = e.touches[0].pageX;
      pos.y = e.touches[0].pageY;
    } else {
      pos.x = e.clientX;
      pos.y = e.clientY;
    }
    e.preventDefault();
  }

  function handleTouchStart(e: TouchEvent) {
    if (e.touches.length === 1) {
      pos.x = e.touches[0].pageX;
      pos.y = e.touches[0].pageY;
    }
  }

  document.removeEventListener("mousemove", handlePointerMove as any);
  document.removeEventListener("touchstart", handlePointerMove as any);
  document.addEventListener("mousemove", updatePos as any);
  document.addEventListener("touchmove", updatePos as any);
  document.addEventListener("touchstart", handleTouchStart as any);

  updatePos(ev);
  createLines();
  render();
}

function render() {
  // If we don't have a context, aren't running yet, or haven't created any lines,
  // just skip this frame. Lines are created on first pointer interaction.
  if (!ctx || !ctx.running || !oscillator || lines.length === 0) return;

  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = `hsla(${Math.round(oscillator.update())},100%,50%,0.025)`;
  ctx.lineWidth = 10;

  for (let t = 0; t < lines.length; t++) {
    const line = lines[t];
    line.update();
    line.draw();
  }

  ctx.frame = (ctx.frame || 0) + 1;
  window.requestAnimationFrame(render);
}

function resizeCanvas() {
  if (!ctx) return;
  ctx.canvas.width = window.innerWidth - 20;
  ctx.canvas.height = window.innerHeight;
}

export const renderCanvas = () => {
  const canvas = document.getElementById("canvas") as HTMLCanvasElement | null;
  if (!canvas) return;

  const context = canvas.getContext("2d") as CanvasRenderingContext2D & {
    running?: boolean;
    frame?: number;
  };
  if (!context) return;

  ctx = context;
  ctx.running = true;
  ctx.frame = 1;

  oscillator = new Oscillator({
    phase: Math.random() * 2 * Math.PI,
    amplitude: 85,
    frequency: 0.0015,
    offset: 285,
  });

  document.addEventListener("mousemove", handlePointerMove as any);
  document.addEventListener("touchstart", handlePointerMove as any);
  document.body.addEventListener("orientationchange", resizeCanvas);
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("focus", () => {
    if (ctx && !ctx.running) {
      ctx.running = true;
      render();
    }
  });
  window.addEventListener("blur", () => {
    if (ctx) ctx.running = false;
  });

  resizeCanvas();

  // kick off animation
  render();
};
