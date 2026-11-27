import { ALIEN_STATS, PET_CATALOG, TANK_THEMES } from './data';
import { hasActivePet } from './engine';
import type { AlienEntity, DropEntity, FishEntity, FoodEntity, GameState, PetEntity, PetId } from './types';

export function renderGame(ctx: CanvasRenderingContext2D, state: GameState): void {
  const { width, height, time } = state;
  const theme = TANK_THEMES[state.tank] ?? TANK_THEMES[1];
  const hasBlip = hasActivePet(state, 'blip');

  ctx.save();
  if (state.screenShake > 0) {
    const mag = state.screenShake * 18;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  // 1. Lush underwater gradient backdrop
  const waterGrad = ctx.createLinearGradient(0, 0, 0, height);
  waterGrad.addColorStop(0, theme.topColor);
  waterGrad.addColorStop(0.58, theme.midColor);
  waterGrad.addColorStop(1, theme.bottomColor);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Animated caustic sunbeams
  ctx.save();
  ctx.fillStyle = theme.rayColor;
  for (let i = 0; i < 6; i++) {
    const baseX = (i * 195 + Math.sin(time * 0.45 + i * 1.4) * 35) - 40;
    ctx.beginPath();
    ctx.moveTo(baseX, 0);
    ctx.lineTo(baseX + 75, 0);
    ctx.lineTo(baseX + 165, height - 70);
    ctx.lineTo(baseX + 45, height - 70);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3. Tank-specific background landmarks (classic PopCap scenery!)
  drawTankLandmarks(ctx, state.tank, width, height, time, theme);

  // 4. Sandy / rocky aquarium floor
  const floorY = height - 64;
  const sandGrad = ctx.createLinearGradient(0, floorY, 0, height);
  sandGrad.addColorStop(0, theme.sandTop);
  sandGrad.addColorStop(1, theme.sandBottom);
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(0, floorY + 12);
  for (let x = 0; x <= width; x += 60) {
    ctx.lineTo(x, floorY + Math.sin(x * 0.014 + state.tank) * 8);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Pebbles on floor
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 16; i++) {
    const px = ((i * 79 + state.tank * 37) % (width - 60)) + 30;
    const py = floorY + 22 + ((i * 29) % 28);
    ctx.beginPath();
    ctx.ellipse(px, py, 9 + (i % 6), 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bubbulator chest if active
  if (state.bubbulator) {
    drawBubbulator(ctx, width * 0.5, floorY + 4, time);
  }

  // 5. Foods
  state.foods.forEach((f) => drawFood(ctx, f, time));

  // 6. Fish (draw non-sheltered fish)
  state.fish.forEach((f) => {
    if (!f.shelteredByWadsworth) {
      drawFish(ctx, f, time, hasBlip);
    }
  });

  // 7. Pets
  state.pets.forEach((p) => {
    if (p.alive) {
      drawPet(ctx, p, time, state.tank === 5);
    }
  });

  // 8. Collectible Drops
  state.drops.forEach((d) => drawDrop(ctx, d, time));

  // 9. Aliens & Projectiles
  state.aliens.forEach((a) => drawAlien(ctx, a, time, hasBlip || state.tank === 5));
  state.projectiles.forEach((p) => drawProjectile(ctx, p, time));

  // 10. Blip Alien Warning Radar & Red Alert Overlay
  if (state.alienWarningTimer > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 14);
    ctx.fillStyle = `rgba(220, 38, 38, ${0.12 + pulse * 0.14})`;
    ctx.fillRect(0, 0, width, height);

    if (hasBlip) {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      const r = 24 + pulse * 18;
      ctx.beginPath();
      ctx.arc(state.alienSpawnX, state.alienSpawnY, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(state.alienSpawnX - r - 8, state.alienSpawnY);
      ctx.lineTo(state.alienSpawnX + r + 8, state.alienSpawnY);
      ctx.moveTo(state.alienSpawnX, state.alienSpawnY - r - 8);
      ctx.lineTo(state.alienSpawnX, state.alienSpawnY + r + 8);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `BLIP RADAR: ${ALIEN_STATS[state.nextAlienPreview].name.toUpperCase()}`,
        state.alienSpawnX,
        state.alienSpawnY - r - 10
      );
      ctx.restore();
    }

    // Classic Warning Banner
    ctx.save();
    ctx.fillStyle = `rgba(185, 28, 28, ${0.84 + pulse * 0.12})`;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    const bw = 420;
    const bh = 44;
    const bx = (width - bw) * 0.5;
    const by = 52;
    roundRect(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ WARNING: ALIEN APPROACHING! ⚠', width * 0.5, by + 29);
    ctx.restore();
  }

  // 11. Lasers
  state.lasers.forEach((l) => {
    const alpha = 1 - l.life / l.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = l.color;
    ctx.lineWidth = l.width + 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(l.x1, l.y1);
    ctx.lineTo(l.x2, l.y2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, l.width * 0.45);
    ctx.stroke();
    ctx.restore();
  });

  // 11b. Coin & Gem Vacuum Vortex Visual
  if (state.vacuumActive) {
    ctx.save();
    ctx.translate(state.vacuumX, state.vacuumY);
    const pulse = 0.5 + 0.5 * Math.sin(time * 12);
    const outerR = 62 + pulse * 10;

    // Soft glowing magnetic field
    const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, outerR);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
    grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.22)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Swirling suction arcs
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const startA = time * 5.2 + (i * Math.PI * 2) / 3;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(103, 232, 249, 0.85)' : 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 28 + (i % 2) * 14, startA, startA + 1.25);
      ctx.stroke();
    }

    // Center magnet core ring
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 12 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 12. Particles
  state.particles.forEach((p) => {
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'bubble') {
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = 'rgba(224, 247, 255, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size + p.life * 75, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'note') {
      ctx.fillStyle = p.color;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText('♪', p.x, p.y);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // 13. Floating Texts
  state.floatingTexts.forEach((t) => {
    const alpha = Math.max(0, 1 - t.life / t.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${Math.round(17 * (t.scale ?? 1))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10, 20, 40, 0.85)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  });

  // 14. Hint Banner (start of level)
  if (state.bannerText && state.bannerTimer > 0 && state.alienWarningTimer <= 0) {
    const alpha = Math.min(1, state.bannerTimer);
    ctx.save();
    ctx.globalAlpha = alpha;
    const maxW = width - 28;
    let fontSize = 13.5;
    ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
    let textW = ctx.measureText(state.bannerText).width;
    if (textW + 32 > maxW) {
      fontSize = Math.max(10.5, (fontSize * (maxW - 32)) / textW);
      ctx.font = `700 ${fontSize.toFixed(1)}px system-ui, sans-serif`;
      textW = ctx.measureText(state.bannerText).width;
    }
    const bw = Math.min(maxW, Math.max(320, textW + 32));
    const bx = (width - bw) * 0.5;
    ctx.fillStyle = 'rgba(8, 32, 66, 0.85)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    roundRect(ctx, bx, height - 46, bw, 34, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(state.bannerText, width * 0.5, height - 24);
    ctx.restore();
  }

  // 15. Water surface shimmer line at top
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 24) {
    const wy = 14 + Math.sin(x * 0.03 + time * 3.2) * 3.5;
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawTankLandmarks(
  ctx: CanvasRenderingContext2D,
  tank: number,
  width: number,
  height: number,
  time: number,
  theme: (typeof TANK_THEMES)[number]
): void {
  const floorY = height - 64;

  // Swaying kelp fronds along both edges
  const kelpPositions = [42, 85, 165, width - 170, width - 92, width - 40];
  kelpPositions.forEach((kx, idx) => {
    ctx.save();
    ctx.strokeStyle = theme.kelpColor;
    ctx.lineWidth = 10 - (idx % 3) * 2;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.58;
    ctx.beginPath();
    ctx.moveTo(kx, floorY + 14);
    const h = 110 + (idx % 3) * 55;
    for (let s = 1; s <= 6; s++) {
      const py = floorY + 14 - (h * s) / 6;
      const sway = Math.sin(time * 2.1 + idx + s * 0.7) * (s * 4.5);
      ctx.lineTo(kx + sway, py);
    }
    ctx.stroke();
    ctx.restore();
  });

  // Tank-specific iconic silhouette in background
  ctx.save();
  ctx.globalAlpha = 0.28;
  if (tank === 1) {
    // Classic sandcastle silhouette
    ctx.fillStyle = '#fcd34d';
    ctx.fillRect(width * 0.68, floorY - 76, 86, 82);
    ctx.fillRect(width * 0.68 - 16, floorY - 96, 26, 100);
    ctx.fillRect(width * 0.68 + 76, floorY - 96, 26, 100);
    ctx.fillStyle = '#0369a1';
    ctx.beginPath();
    ctx.arc(width * 0.68 + 43, floorY + 4, 18, Math.PI, 0);
    ctx.fill();
  } else if (tank === 2) {
    // Glowing starlight coral arches
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(width * 0.28, floorY + 10, 95, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(width * 0.72, floorY + 10, 72, Math.PI, 0);
    ctx.stroke();
  } else if (tank === 3) {
    // Sunken temple columns
    ctx.fillStyle = '#94a3b8';
    [0.24, 0.36, 0.74].forEach((r, idx) => {
      const ch = 120 + idx * 35;
      ctx.fillRect(width * r, floorY - ch, 30, ch + 10);
      ctx.fillRect(width * r - 6, floorY - ch, 42, 12);
    });
  } else if (tank === 4) {
    // Sunken pirate galleon silhouette
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(width * 0.56, floorY - 20);
    ctx.lineTo(width * 0.84, floorY - 35);
    ctx.lineTo(width * 0.78, floorY + 12);
    ctx.lineTo(width * 0.6, floorY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(width * 0.69, floorY - 145, 9, 125);
    ctx.fillRect(width * 0.62, floorY - 120, 140, 7);
  } else if (tank === 5) {
    // Cyrax neon bio-rings
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.45, 160 + Math.sin(time * 2) * 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBubbulator(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#854d0e';
  ctx.strokeStyle = '#422006';
  ctx.lineWidth = 3;
  roundRect(ctx, -26, -18, 52, 24, 6);
  ctx.fill();
  ctx.stroke();
  // Lid pulsing with bubbles
  const open = 6 + Math.abs(Math.sin(time * 4)) * 8;
  ctx.fillStyle = '#ca8a04';
  roundRect(ctx, -28, -24 - open, 56, 12, 5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFood(ctx: CanvasRenderingContext2D, f: FoodEntity, time: number): void {
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.kind === 'star_potion') {
    // Glowing pink-purple Star Potion flask!
    ctx.fillStyle = '#f472b6';
    ctx.strokeStyle = '#831843';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-4, -12, 8, 8);
    ctx.strokeRect(-4, -12, 8, 8);
    drawStarShape(ctx, 0, 4, 5, 6, 3, '#fde047');
  } else if (f.kind === 'pellet_3') {
    // Level 3 pink-white mega capsule
    ctx.rotate(Math.sin(time * 6 + f.phase) * 0.25);
    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = '#4c0519';
    ctx.lineWidth = 2;
    roundRect(ctx, -9, -5, 18, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    roundRect(ctx, 0, -5, 9, 10, 4);
    ctx.fill();
    ctx.stroke();
  } else if (f.kind === 'pellet_2') {
    // Level 2 green nutritious pill
    ctx.fillStyle = '#22c55e';
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bbf7d0';
    ctx.beginPath();
    ctx.arc(-2, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Classic Level 1 brown flake pellet
    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawFish(ctx: CanvasRenderingContext2D, f: FishEntity, time: number, showBlipHunger: boolean): void {
  ctx.save();
  ctx.translate(f.x, f.y);
  if (!f.alive) {
    ctx.scale(f.facing, -1); // Belly up!
    ctx.globalAlpha = 0.78;
  } else {
    ctx.scale(f.facing, 1);
  }

  const wag = Math.sin(f.swimPhase) * 0.22;
  const hungry = f.hunger > 58;

  if (f.species === 'guppy') {
    const scale = f.stage === 0 ? 0.68 : f.stage === 1 ? 0.92 : f.stage === 2 ? 1.15 : 1.3;
    ctx.scale(scale, scale);

    const bodyColor = !f.alive
      ? '#9ca3af'
      : hungry
      ? '#86a76c'
      : f.starGuppy
      ? '#ec4899'
      : f.stage >= 3
      ? '#9333ea'
      : f.tint ?? '#ff9d00';
    const finColor = f.starGuppy ? '#fde047' : f.stage >= 3 ? '#facc15' : '#ff5e00';

    // Tail fin
    ctx.save();
    ctx.translate(-18, 0);
    ctx.rotate(wag);
    ctx.fillStyle = finColor;
    ctx.strokeStyle = '#3b1500';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-14, -12);
    ctx.quadraticCurveTo(-9, 0, -14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Dorsal fin
    ctx.fillStyle = finColor;
    ctx.strokeStyle = '#3b1500';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.quadraticCurveTo(2, -26, 12, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Plump PopCap cartoon body
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular belly highlight
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.ellipse(-2, -6, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pectoral side fin
    ctx.fillStyle = finColor;
    ctx.beginPath();
    ctx.ellipse(-2, 5, 6, 3.8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Star emblem for Star Guppy
    if (f.starGuppy) {
      drawStarShape(ctx, -4, 2, 5, 7, 3.2, '#fde047');
    }

    // Royal Crown for King Guppy!
    if (f.stage >= 3) {
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, -15);
      ctx.lineTo(-12, -26);
      ctx.lineTo(-4, -20);
      ctx.lineTo(0, -29);
      ctx.lineTo(4, -20);
      ctx.lineTo(12, -26);
      ctx.lineTo(9, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Expressive cartoon eye
    drawCartoonEye(ctx, 10, -4, 6.2, !f.alive, hungry);

    // Smile or chomp mouth
    ctx.strokeStyle = '#3b1500';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (f.chompTimer > 0) {
      ctx.fillStyle = '#991b1b';
      ctx.arc(17, 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (hungry) {
      ctx.arc(16, 8, 4, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.arc(15, 3, 4.5, 0.2, Math.PI * 0.8);
      ctx.stroke();
    }
  } else if (f.species === 'carnivore') {
    // Fierce black-and-red piranha Carnivore
    ctx.save();
    ctx.translate(-26, 0);
    ctx.rotate(wag);
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-17, -15);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-17, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Jagged crimson dorsal spike fin
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-14, -15);
    ctx.lineTo(-5, -28);
    ctx.lineTo(2, -19);
    ctx.lineTo(10, -27);
    ctx.lineTo(14, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = hungry ? '#57534e' : f.tint ?? '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 29, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Red belly stripe
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.ellipse(2, 9, 20, 8, 0, 0, Math.PI);
    ctx.fill();

    // Pectoral spike fin
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(2, 4);
    ctx.lineTo(-10, 14);
    ctx.lineTo(-2, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sharp white teeth!
    ctx.fillStyle = '#ffffff';
    for (let t = 0; t < 4; t++) {
      ctx.beginPath();
      ctx.moveTo(10 + t * 4.2, 6);
      ctx.lineTo(12 + t * 4.2, 13);
      ctx.lineTo(14 + t * 4.2, 6);
      ctx.closePath();
      ctx.fill();
    }
    drawCartoonEye(ctx, 13, -6, 6.5, !f.alive, true);
  } else if (f.species === 'starcatcher') {
    // Goofy bright orange bottom-crawling Starcatcher with wide upward mouth
    const bodyCol = hungry ? '#78716c' : '#fb923c';
    // Stubby side flippers
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-22, 6);
    ctx.lineTo(-33, 12);
    ctx.lineTo(-24, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(22, 6);
    ctx.lineTo(33, 12);
    ctx.lineTo(24, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wide scoop body
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, 14);
    ctx.quadraticCurveTo(-24, -14, -10, -14);
    ctx.quadraticCurveTo(0, 2, 10, -14);
    ctx.quadraticCurveTo(24, -14, 24, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wide scoop mouth throat
    ctx.fillStyle = '#9a3412';
    ctx.beginPath();
    ctx.ellipse(0, -6, 10, 5, 0, 0, Math.PI);
    ctx.fill();

    // Yellow spots
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-11, 4, 3.8, 0, Math.PI * 2);
    ctx.arc(11, 5, 3.5, 0, Math.PI * 2);
    ctx.arc(0, 7, 4, 0, Math.PI * 2);
    ctx.fill();

    drawCartoonEye(ctx, -12, -14, 5.5, !f.alive, hungry);
    drawCartoonEye(ctx, 12, -14, 5.5, !f.alive, hungry);
  } else if (f.species === 'guppycruncher') {
    // Spiny indigo-purple armored bottom Guppycruncher
    ctx.save();
    ctx.translate(-24, 2);
    ctx.rotate(wag * 0.7);
    ctx.fillStyle = '#6366f1';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-14, -10);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Stubby walking crab-feet
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3.5;
    [-14, 0, 14].forEach((lx) => {
      ctx.beginPath();
      ctx.moveTo(lx, 14);
      ctx.lineTo(lx + 4, 22);
      ctx.stroke();
    });

    // Spiky top plates
    ctx.fillStyle = '#c084fc';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2.6;
    [-14, -3, 8].forEach((sx) => {
      ctx.beginPath();
      ctx.moveTo(sx - 5, -12);
      ctx.lineTo(sx, -25);
      ctx.lineTo(sx + 5, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Body
    ctx.fillStyle = hungry ? '#64748b' : '#4f46e5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 1, 27, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Magenta belly stripe
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.ellipse(-2, 10, 18, 6, 0, 0, Math.PI);
    ctx.fill();

    // Crunching fang jaw
    ctx.fillStyle = '#ffffff';
    for (let t = 0; t < 3; t++) {
      ctx.beginPath();
      ctx.moveTo(10 + t * 5, 7);
      ctx.lineTo(12.5 + t * 5, 14);
      ctx.lineTo(15 + t * 5, 7);
      ctx.closePath();
      ctx.fill();
    }
    drawCartoonEye(ctx, 13, -5, 6, !f.alive, true);
  } else if (f.species === 'beetlemuncher') {
    // Sleek emerald-gold Beetlemuncher with crescent fins & jewel flank!
    ctx.save();
    ctx.translate(-26, 0);
    ctx.rotate(wag);
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-18, -16);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-18, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Sweeping dorsal sail fin
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-14, -15);
    ctx.quadraticCurveTo(-2, -32, 12, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ventral fin
    ctx.beginPath();
    ctx.moveTo(-8, 16);
    ctx.lineTo(-14, 27);
    ctx.lineTo(4, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Emerald body
    ctx.fillStyle = hungry ? '#6b7280' : '#059669';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Jewel gold flank & cheek stripe
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(-5, 0, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a7f3d0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(10, 2, 7, -0.7, 0.9);
    ctx.stroke();

    drawCartoonEye(ctx, 16, -5, 6.5, !f.alive, hungry);
  } else if (f.species === 'breeder') {
    // Plump rosy-coral Momma Breeder fish with lush fins & clean curved stripes
    const sc = 0.85 + f.stage * 0.2;
    ctx.scale(sc, sc);

    // Fan tail fin
    ctx.save();
    ctx.translate(-21, 0);
    ctx.rotate(wag);
    ctx.fillStyle = '#fda4af';
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-16, -16, -15, 0);
    ctx.quadraticCurveTo(-16, 16, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Flowing dorsal fin
    ctx.fillStyle = '#fda4af';
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-10, -16);
    ctx.quadraticCurveTo(2, -28, 13, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Body + cleanly clipped stripes
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 19, 0, 0, Math.PI * 2);
    ctx.fillStyle = hungry ? '#9ca3af' : '#fb7185';
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-9, -20);
    ctx.quadraticCurveTo(-3, 0, -9, 20);
    ctx.moveTo(1, -20);
    ctx.quadraticCurveTo(7, 0, 1, 20);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 19, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Pearl crest
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(4, -20, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCartoonEye(ctx, 12, -5, 6, !f.alive, hungry);
  } else if (f.species === 'ultravore') {
    // Massive horned Ultravore sea dragon!
    ctx.save();
    ctx.translate(-38, 0);
    ctx.rotate(wag);
    ctx.fillStyle = '#6d28d9';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-24, -22);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-24, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Back dragon spines
    ctx.fillStyle = '#2dd4bf';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2.8;
    [-18, -4].forEach((sx) => {
      ctx.beginPath();
      ctx.moveTo(sx - 6, -24);
      ctx.lineTo(sx, -36);
      ctx.lineTo(sx + 6, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = hungry ? '#64748b' : '#7c3aed';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing teal scales & twin horns
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.ellipse(-8, -10, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Winged pectoral fin
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(-24, 26);
    ctx.lineTo(4, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(8, -24);
    ctx.lineTo(20, -40);
    ctx.lineTo(18, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Massive jaw + fangs
    ctx.fillStyle = '#ffffff';
    for (let t = 0; t < 5; t++) {
      ctx.beginPath();
      ctx.moveTo(14 + t * 5, 9);
      ctx.lineTo(16.5 + t * 5, 18);
      ctx.lineTo(19 + t * 5, 9);
      ctx.closePath();
      ctx.fill();
    }
    drawCartoonEye(ctx, 20, -8, 8.5, !f.alive, true);
  }

  ctx.restore();

  // Virtual tank fish name tag
  if (f.name && f.alive) {
    ctx.save();
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText(f.name, f.x, f.y - 24);
    ctx.restore();
  }

  // Blip hunger indicator bubble
  if (showBlipHunger && f.alive && hungry) {
    ctx.save();
    const bob = Math.sin(time * 8) * 3;
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(f.x, f.y - 28 + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', f.x, f.y - 24 + bob);
    ctx.restore();
  }
}

function drawPet(ctx: CanvasRenderingContext2D, p: PetEntity, time: number, showHpBar: boolean): void {
  const form: PetId = p.activeForm;
  const meta = PET_CATALOG[form];
  const bob = Math.sin(p.phase) * 4;
  const finWag = Math.sin(p.phase * 1.4) * 0.24;

  ctx.save();
  ctx.translate(p.x, p.y + (form === 'stinky' || form === 'niko' || form === 'rufus' || form === 'rhubarb' ? 0 : bob));
  ctx.scale(p.facing, 1);

  switch (form) {
    case 'stinky': {
      // Spiral shell snail
      if (p.state !== 'hiding') {
        ctx.fillStyle = '#fde68a';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(6, 8, 22, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(18, 2);
        ctx.lineTo(24, -10);
        ctx.moveTo(12, 2);
        ctx.lineTo(15, -10);
        ctx.stroke();
        drawCartoonEye(ctx, 24, -11, 4.5, false, false);
        drawCartoonEye(ctx, 15, -11, 4.5, false, false);
      }
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-4, -2, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-4, -2, 10, 0, Math.PI * 1.6);
      ctx.stroke();
      break;
    }

    case 'niko': {
      // Giant purple oyster with glowing pearl when ready!
      ctx.fillStyle = '#c084fc';
      ctx.strokeStyle = '#581c87';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 10, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const openAngle = p.state === 'pearl_ready' ? -0.58 : -0.05;
      ctx.save();
      ctx.translate(-22, 6);
      ctx.rotate(openAngle);
      ctx.fillStyle = '#d8b4fe';
      ctx.beginPath();
      ctx.ellipse(22, -4, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (p.state === 'pearl_ready') {
        const glow = 11 + Math.sin(time * 8) * 2;
        ctx.fillStyle = '#fffbeb';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(2, 2, glow, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'itchy': {
      // Sleek blue swordfish with tail, racing stripe, and tall sail fin
      ctx.save();
      ctx.translate(-23, 0);
      ctx.rotate(finWag);
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-14, -12);
      ctx.lineTo(-9, 0);
      ctx.lineTo(-14, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(18, -3);
      ctx.lineTo(44, 0);
      ctx.lineTo(18, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, 1);
      ctx.lineTo(22, 1);
      ctx.stroke();
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.lineTo(0, -27);
      ctx.lineTo(12, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawCartoonEye(ctx, 11, -3, 5.5, false, p.state === 'attacking');
      break;
    }

    case 'prego': {
      // Plump rosy-pink Momma Fish with golden bow crest & ruffled tail
      ctx.save();
      ctx.translate(-20, 2);
      ctx.rotate(finWag);
      ctx.fillStyle = '#f9a8d4';
      ctx.strokeStyle = '#831843';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-16, -14, -14, 0);
      ctx.quadraticCurveTo(-16, 14, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#831843';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 23, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fce7f3';
      ctx.beginPath();
      ctx.ellipse(0, 9, 14, 7, 0, 0, Math.PI);
      ctx.fill();
      // Golden ribbon bow on top
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#831843';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(-9, -24);
      ctx.lineTo(-4, -13);
      ctx.moveTo(0, -16);
      ctx.lineTo(9, -24);
      ctx.lineTo(4, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawCartoonEye(ctx, 11, -3, 5.5, false, false);
      break;
    }

    case 'zorf': {
      // Upright S-curved Seahorse with tubular snout, crown crest, dorsal fin, belly ridges & curled tail!
      // Fluttering dorsal fin
      ctx.save();
      ctx.translate(-10, -2);
      ctx.rotate(Math.sin(time * 12) * 0.22);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#3b0764';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.quadraticCurveTo(-14, -6, -11, 5);
      ctx.quadraticCurveTo(-10, 10, 0, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Crown crest
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#3b0764';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, -21);
      ctx.lineTo(-9, -30);
      ctx.lineTo(-1, -24);
      ctx.lineTo(4, -32);
      ctx.lineTo(8, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upright S-curved body + snout + curled tail
      ctx.fillStyle = '#a855f7';
      ctx.strokeStyle = '#3b0764';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-2, -23);
      ctx.quadraticCurveTo(12, -23, 12, -13);
      ctx.lineTo(27, -11);
      ctx.quadraticCurveTo(29, -6, 25, -5);
      ctx.lineTo(12, -5);
      ctx.quadraticCurveTo(16, 8, 7, 17);
      ctx.quadraticCurveTo(0, 25, 8, 28);
      ctx.quadraticCurveTo(14, 29, 12, 22);
      ctx.quadraticCurveTo(8, 21, 9, 25);
      ctx.quadraticCurveTo(-4, 34, -8, 18);
      ctx.quadraticCurveTo(-11, 6, -9, -8);
      ctx.quadraticCurveTo(-9, -22, -2, -23);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Segmented golden belly rings
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(2, -1);
      ctx.quadraticCurveTo(9, 0, 11, 3);
      ctx.moveTo(1, 5);
      ctx.quadraticCurveTo(9, 7, 10, 10);
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(6, 14, 7, 16);
      ctx.stroke();

      drawCartoonEye(ctx, 5, -14, 4.6, false, false);
      break;
    }

    case 'clyde': {
      // Translucent pink jellyfish
      ctx.fillStyle = 'rgba(255, 112, 166, 0.85)';
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -4, 18, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 3;
      [-10, -3, 4, 11].forEach((tx, idx) => {
        ctx.beginPath();
        ctx.moveTo(tx, -4);
        ctx.quadraticCurveTo(tx + Math.sin(time * 6 + idx) * 6, 12, tx, 24);
        ctx.stroke();
      });
      drawCartoonEye(ctx, -6, -9, 4, false, false);
      drawCartoonEye(ctx, 6, -9, 4, false, false);
      break;
    }

    case 'vert': {
      // Skeleton Fish: skull head, exposed spine, curved ribs, skeletal tail!
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Bony tail rays
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-29, -11);
      ctx.moveTo(-18, 0);
      ctx.lineTo(-30, 0);
      ctx.moveTo(-18, 0);
      ctx.lineTo(-29, 11);
      ctx.stroke();

      // Curved skeletal ribs
      [-12, -5, 2].forEach((rx) => {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(rx, -11);
        ctx.quadraticCurveTo(rx - 3, 0, rx, 11);
        ctx.stroke();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      });

      // Grinning skull head
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(14, -1, 13, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(18, -3, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(19, -3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'rufus': {
      // Red Fiddler Crab with ONE MASSIVE golden fiddler claw + tiny left claw
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 3;
      [-14, -7, 7, 14].forEach((lx) => {
        ctx.beginPath();
        ctx.moveTo(lx, 10);
        ctx.lineTo(lx * 1.4, 20);
        ctx.stroke();
      });
      // Small back claw
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-20, -4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // GIANT front fiddler claw!
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.ellipse(20, -10, 14, 10, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Crab carapace
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.ellipse(0, 3, 19, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCartoonEye(ctx, -6, -12, 4.2, false, p.state === 'attacking');
      drawCartoonEye(ctx, 6, -12, 4.2, false, p.state === 'attacking');
      break;
    }

    case 'rhubarb': {
      // Hermit Crab in a large spiral cream/amber conch shell!
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 3;
      [-4, 6, 14].forEach((lx) => {
        ctx.beginPath();
        ctx.moveTo(lx, 10);
        ctx.lineTo(lx + 4, 20);
        ctx.stroke();
      });
      // Spiral Conch Shell
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-24, 6);
      ctx.quadraticCurveTo(-18, -22, 6, -14);
      ctx.quadraticCurveTo(18, -4, 10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.lineTo(-6, 6);
      ctx.moveTo(-4, -12);
      ctx.lineTo(3, 6);
      ctx.stroke();
      // Orange hermit crab body & small symmetrical nippers
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#7c2d12';
      ctx.beginPath();
      ctx.ellipse(12, 5, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(24, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCartoonEye(ctx, 13, -7, 4.2, false, false);
      drawCartoonEye(ctx, 21, -6, 4.2, false, false);
      break;
    }

    case 'meryl': {
      // Cartoon Mermaid with flowing golden hair and shimmering teal tail fluke!
      ctx.save();
      ctx.translate(-14, 8);
      ctx.rotate(finWag * 0.7);
      ctx.fillStyle = '#2dd4bf';
      ctx.strokeStyle = '#042f2e';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(14, -4);
      ctx.quadraticCurveTo(-2, 8, -14, 2);
      ctx.lineTo(-24, -8);
      ctx.lineTo(-18, 4);
      ctx.lineTo(-24, 14);
      ctx.lineTo(-8, 10);
      ctx.quadraticCurveTo(6, 12, 16, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Torso
      ctx.fillStyle = '#fed7aa';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2.4;
      roundRect(ctx, -4, -8, 14, 16, 5);
      ctx.fill();
      ctx.stroke();
      // Lavender seashell top
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(5, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Golden hair + head
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(-2, -16, 12, 10, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(5, -16, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCartoonEye(ctx, 8, -17, 3.6, false, false);
      break;
    }

    case 'wadsworth': {
      // Big friendly blue whale with tail fluke and blowhole spout!
      ctx.save();
      ctx.translate(-30, 0);
      ctx.rotate(finWag * 0.6);
      ctx.fillStyle = '#1d4ed8';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-14, -12);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-14, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dbeafe';
      ctx.beginPath();
      ctx.ellipse(4, 11, 24, 9, 0, 0, Math.PI);
      ctx.fill();
      if (p.state === 'sheltering') {
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.arc(24, 6, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      drawCartoonEye(ctx, 14, -6, 6, false, false);
      break;
    }

    case 'seymour': {
      // Sea Turtle with patterned emerald shell and paddling flippers!
      const paddle = Math.sin(time * 4 + p.phase) * 0.25;
      ctx.fillStyle = '#86efac';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 2.4;
      // Back flipper
      ctx.beginPath();
      ctx.ellipse(-14, 12, 9, 4.5, -0.5 + paddle, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Head
      ctx.beginPath();
      ctx.ellipse(22, -2, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Domed green shell
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(-2, 0, 21, 15, 0, Math.PI, 0);
      ctx.lineTo(19, 8);
      ctx.lineTo(-23, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Scute markings
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(6, -10);
      ctx.lineTo(10, 0);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.stroke();
      // Front flipper
      ctx.fillStyle = '#86efac';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(8, 12, 11, 5, 0.5 - paddle, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCartoonEye(ctx, 25, -4, 4.2, false, false);
      break;
    }

    case 'shrapnel': {
      // Riveted Metal Robot Fish with hazard stripe, glowing visor eye & blinking antenna
      ctx.save();
      ctx.translate(-22, 0);
      ctx.rotate(finWag);
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-13, -11);
      ctx.lineTo(-13, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, -26);
      ctx.stroke();
      ctx.fillStyle = Math.floor(time * 6) % 2 === 0 ? '#ef4444' : '#fde047';
      ctx.beginPath();
      ctx.arc(0, -27, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      roundRect(ctx, -22, -14, 44, 28, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-10, -13, 7, 26);
      // Glowing porthole eye
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(11, -3, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(11, -3, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'gumbo': {
      // Deep-indigo Anglerfish with fangs & glowing lantern stalk
      ctx.save();
      ctx.translate(-21, 0);
      ctx.rotate(finWag);
      ctx.fillStyle = '#6366f1';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-13, -11);
      ctx.lineTo(-13, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#4338ca';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 23, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing lantern lure
      ctx.strokeStyle = '#c7d2fe';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(8, -14);
      ctx.quadraticCurveTo(24, -29, 29, -12);
      ctx.stroke();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
      ctx.beginPath();
      ctx.arc(29, -10, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(29, -10, 6.2, 0, Math.PI * 2);
      ctx.fill();

      // Underbite teeth
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(12, 8);
      ctx.lineTo(15, 2);
      ctx.lineTo(18, 8);
      ctx.closePath();
      ctx.fill();
      drawCartoonEye(ctx, 11, -5, 5.5, false, false);
      break;
    }

    case 'blip': {
      // Sleek bright-cyan Porpoise with curved dorsal fin & bottle snout!
      ctx.save();
      ctx.translate(-23, 2);
      ctx.rotate(finWag * 0.7);
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#082f49';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-12, -10);
      ctx.lineTo(-12, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Dorsal fin
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#082f49';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-6, -11);
      ctx.quadraticCurveTo(-2, -25, 8, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bottle-nose porpoise silhouette
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-22, 2);
      ctx.quadraticCurveTo(-12, -15, 12, -11);
      ctx.lineTo(29, -2);
      ctx.quadraticCurveTo(32, 3, 25, 6);
      ctx.lineTo(14, 9);
      ctx.quadraticCurveTo(-8, 15, -22, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.ellipse(2, 6, 14, 5, 0, 0, Math.PI);
      ctx.fill();
      drawCartoonEye(ctx, 13, -3, 4.5, false, false);
      break;
    }

    case 'nimbus': {
      // Graceful wide-winged Manta Ray with wing flap & whip tail!
      const flap = Math.sin(time * 5 + p.phase) * 7;
      ctx.strokeStyle = '#1e40af';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-18, 2);
      ctx.quadraticCurveTo(-30, 8, -38, 14);
      ctx.stroke();

      ctx.fillStyle = '#60a5fa';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.quadraticCurveTo(4, -22 - flap, -22, 0);
      ctx.quadraticCurveTo(4, 16 + flap * 0.5, 26, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e0e7ff';
      ctx.beginPath();
      ctx.ellipse(4, 4, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCartoonEye(ctx, 14, -4, 4.5, false, false);
      break;
    }

    case 'amp': {
      // Crackling S-curved Electric Eel with cyan dorsal crest!
      const wave = Math.sin(time * 8 + p.phase) * 6;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, wave - 4);
      ctx.quadraticCurveTo(-6, -15, 10, 0);
      ctx.stroke();

      ctx.strokeStyle = p.state === 'charging' ? '#fde047' : '#f59e0b';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(-26, wave);
      ctx.quadraticCurveTo(-6, -12, 10, 4);
      ctx.lineTo(24, 0);
      ctx.stroke();
      if (p.state === 'charging') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 26 + Math.sin(time * 16) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawCartoonEye(ctx, 18, -3, 5, false, false);
      break;
    }

    case 'gash': {
      // Fierce Shark with tall dorsal fin, crescent tail, white belly & toothy grin!
      ctx.save();
      ctx.translate(-25, 0);
      ctx.rotate(finWag);
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-15, -16);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-13, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Tall dorsal fin
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-8, -12);
      ctx.lineTo(2, -30);
      ctx.lineTo(10, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Torpedo shark body
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(-25, 0);
      ctx.quadraticCurveTo(-8, -16, 18, -11);
      ctx.lineTo(31, -2);
      ctx.quadraticCurveTo(28, 12, 8, 13);
      ctx.quadraticCurveTo(-14, 14, -25, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(4, 8, 16, 4.5, 0, 0, Math.PI);
      ctx.fill();
      // Teeth
      ctx.fillStyle = '#ffffff';
      for (let t = 0; t < 3; t++) {
        ctx.beginPath();
        ctx.moveTo(14 + t * 4, 4);
        ctx.lineTo(16 + t * 4, 9);
        ctx.lineTo(18 + t * 4, 4);
        ctx.closePath();
        ctx.fill();
      }
      drawCartoonEye(ctx, 16, -4, 4.8, false, true);
      break;
    }

    case 'angie': {
      // Crescent-finned tropical Angelfish with feathered angel wing & glowing golden halo!
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(2, -25, 13, 4, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Veil top & bottom fins
      ctx.fillStyle = '#fef9c3';
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, -10);
      ctx.quadraticCurveTo(-18, -28, -24, -22);
      ctx.quadraticCurveTo(-12, -8, -10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4, 10);
      ctx.quadraticCurveTo(-18, 28, -24, 22);
      ctx.quadraticCurveTo(-12, 8, -10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Diamond angelfish body
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.quadraticCurveTo(2, -20, 20, 0);
      ctx.quadraticCurveTo(2, 20, -14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Feathered angel wing
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-3, 2, 10, 6, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCartoonEye(ctx, 10, -3, 4.8, false, false);
      break;
    }

    case 'presto': {
      // Wizard Tadpole: round violet tadpole with wiggly tail & tall starry wizard hat!
      const tailWig = Math.sin(time * 10 + p.phase) * 5;
      ctx.fillStyle = '#c084fc';
      ctx.strokeStyle = '#3b0764';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-12, 2);
      ctx.quadraticCurveTo(-24, -6 + tailWig, -32, 2);
      ctx.quadraticCurveTo(-24, 10 + tailWig, -12, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Round tadpole body
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(2, 2, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Starry Wizard Hat
      ctx.fillStyle = '#6b21a8';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -10);
      ctx.lineTo(2, -33);
      ctx.lineTo(18, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(2, -10, 18, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawCartoonEye(ctx, 8, 0, 4.8, false, false);
      break;
    }

    case 'brinkley': {
      // Adorable Scuba Elephant with brass diving dome, floppy ear & trunk snorkel!
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.6;
      // Chubby body
      ctx.beginPath();
      ctx.ellipse(-6, 4, 18, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Floppy ear
      ctx.beginPath();
      ctx.ellipse(-6, -2, 8, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glass dome scuba helmet
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(10, -4, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Trunk snorkel sticking out
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(16, -2);
      ctx.quadraticCurveTo(30, -2, 31, -15);
      ctx.stroke();
      drawCartoonEye(ctx, 13, -7, 4.5, false, false);
      break;
    }

    case 'nostradamus': {
      // Giant pink-peach Nose Fish with nostril, bushy white mustache & tiny mint fins!
      ctx.save();
      ctx.translate(-18, 2);
      ctx.rotate(finWag);
      ctx.fillStyle = '#86efac';
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-12, -10);
      ctx.lineTo(-12, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Bulbous nose silhouette
      ctx.fillStyle = '#fda4af';
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.quadraticCurveTo(-14, -17, 4, -14);
      ctx.quadraticCurveTo(28, -6, 28, 8);
      ctx.quadraticCurveTo(26, 18, 8, 16);
      ctx.quadraticCurveTo(-16, 16, -18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Nostril & bushy white brow
      ctx.fillStyle = '#4c0519';
      ctx.beginPath();
      ctx.ellipse(18, 9, 4, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-2, -12);
      ctx.quadraticCurveTo(6, -18, 14, -11);
      ctx.stroke();
      drawCartoonEye(ctx, 7, -6, 4.5, false, false);
      break;
    }

    case 'stanley': {
      // Undulating emerald Sea Serpent with golden belly & spiky crest!
      const u1 = Math.sin(time * 6 + p.phase) * 5;
      const u2 = Math.cos(time * 6 + p.phase) * 5;
      // Crest spikes
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 2;
      [-14, 0, 12].forEach((sx, idx) => {
        const sy = idx === 1 ? -10 + u2 : -6 + u1;
        ctx.beginPath();
        ctx.moveTo(sx - 4, sy);
        ctx.lineTo(sx, sy - 9);
        ctx.lineTo(sx + 4, sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      // Serpentine body
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-28, u1);
      ctx.quadraticCurveTo(-12, -14 + u2, 2, 2 + u1);
      ctx.quadraticCurveTo(14, 14, 22, -6);
      ctx.stroke();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 10;
      ctx.stroke();

      // Dragon head
      ctx.fillStyle = '#10b981';
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(24, -8, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCartoonEye(ctx, 27, -10, 4.2, false, false);
      break;
    }

    case 'walter': {
      // Boxer Penguin + red sweatband + spring boxing glove!
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(3, 3, 11, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      // Red boxing sweatband
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-14, -14, 28, 5);
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(14, -4);
      ctx.lineTo(25, -1);
      ctx.lineTo(14, 3);
      ctx.closePath();
      ctx.fill();
      drawCartoonEye(ctx, 7, -8, 4.5, false, false);
      if (p.punchTimer > 0) {
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(48, 0);
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(52, 0, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();

  // Pet name subtle pill
  ctx.save();
  ctx.font = '800 10.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = 3;
  const label = p.petId === 'presto' && p.activeForm !== 'presto' ? `Presto (${meta.name})` : meta.name;
  ctx.strokeText(label, p.x, p.y + 28);
  ctx.fillText(label, p.x, p.y + 28);

  if (showHpBar) {
    const ratio = Math.max(0, p.hp / p.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(p.x - 20, p.y - 34, 40, 6);
    ctx.fillStyle = ratio > 0.5 ? '#4ade80' : '#ef4444';
    ctx.fillRect(p.x - 19, p.y - 33, 38 * ratio, 4);
  }
  ctx.restore();
}

function drawDrop(ctx: CanvasRenderingContext2D, d: DropEntity, time: number): void {
  const blink = d.life > d.maxLife - 2.2 && Math.floor(time * 12) % 2 === 0;
  if (blink) return;

  ctx.save();
  ctx.translate(d.x, d.y);

  if (d.kind === 'silver' || d.kind === 'gold') {
    const spin = Math.max(0.25, Math.abs(Math.cos(time * 4.5 + d.phase)));
    ctx.scale(spin, 1);
    ctx.fillStyle = d.kind === 'gold' ? '#facc15' : '#e2e8f0';
    ctx.strokeStyle = d.kind === 'gold' ? '#854d0e' : '#475569';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.kind === 'gold' ? '#713f12' : '#334155';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', 0, 5);
  } else if (d.kind === 'star' || d.kind === 'shell_star') {
    ctx.rotate(Math.sin(time * 4 + d.phase) * 0.25);
    drawStarShape(ctx, 0, 0, 5, 14, 6.5, '#fde047', '#a16207');
  } else if (d.kind === 'diamond' || d.kind === 'shell_diamond') {
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(13, -3);
    ctx.lineTo(0, 15);
    ctx.lineTo(-13, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(5, -3);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, -3);
    ctx.closePath();
    ctx.fill();
  } else if (d.kind === 'pearl' || d.kind === 'niko_pearl' || d.kind === 'shell_pearl') {
    const grad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 14);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.65, '#f5d0fe');
    grad.addColorStop(1, '#a855f7');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#6b21a8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (d.kind === 'beetle') {
    // Iridescent rising Beetle!
    ctx.fillStyle = '#a855f7';
    ctx.strokeStyle = '#3b0764';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(0, -3, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'chest' || d.kind === 'shell_chest') {
    // Glowing Treasure Chest ($2,000!)
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.5;
    roundRect(ctx, -16, -12, 32, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-16, -3, 32, 5);
    ctx.fillRect(-4, -5, 8, 10);
  } else if (d.kind === 'bomb') {
    // Shrapnel clicking bomb!
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 2, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(5, -13, 4 + Math.sin(time * 24) * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'snot') {
    ctx.fillStyle = '#86efac';
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Shell currency (Spiral Shell)
    ctx.fillStyle = d.kind === 'shell_gold' ? '#fde047' : '#e0f2fe';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 1.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawAlien(ctx: CanvasRenderingContext2D, a: AlienEntity, time: number, showHp: boolean): void {
  const stats = ALIEN_STATS[a.kind];
  const r = stats.radius;
  const wobble = Math.sin(a.phase) * 4;

  ctx.save();
  ctx.translate(a.x, a.y + wobble);
  ctx.scale(a.facing, 1);

  const bodyFill =
    a.hitFlash > 0
      ? '#ffffff'
      : a.kind === 'psychosquid' && a.psychoRed
      ? '#ef4444'
      : stats.color;

  ctx.fillStyle = bodyFill;
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 3.5;

  if (a.kind === 'cyrax') {
    // Dr. Cyrax giant bio-brain boss!
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Mechanical arms
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-r + 5, 10);
    ctx.lineTo(-r - 22, 26 + Math.sin(time * 5) * 8);
    ctx.moveTo(r - 5, 10);
    ctx.lineTo(r + 22, 26 - Math.sin(time * 5) * 8);
    ctx.stroke();
    // Glowing alien brain dome
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(0, -14, r * 0.56, Math.PI, 0);
    ctx.fill();
    // 3 glowing eyes
    drawCartoonEye(ctx, -18, 6, 9, false, true);
    drawCartoonEye(ctx, 0, 2, 11, false, true);
    drawCartoonEye(ctx, 18, 6, 9, false, true);
  } else if (a.kind === 'bilaterus') {
    // Two-headed serpentine bone dragon!
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(-36, Math.sin(time * 6) * 8);
    ctx.quadraticCurveTo(0, -14, 36, -Math.sin(time * 6) * 8);
    ctx.stroke();
    // Head 1
    if (a.bilaterusHead1Hp > 0) {
      ctx.fillStyle = a.hitFlash > 0 ? '#fff' : '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(36, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCartoonEye(ctx, 40, -5, 6, false, true);
    }
    // Head 2
    if (a.bilaterusHead2Hp > 0) {
      ctx.fillStyle = a.hitFlash > 0 ? '#fff' : '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-36, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCartoonEye(ctx, -40, -5, 6, false, true);
    }
  } else if (a.kind === 'psychosquid') {
    // Tentacled Psychosquid
    ctx.strokeStyle = bodyFill;
    ctx.lineWidth = 7;
    for (let t = -2; t <= 2; t++) {
      ctx.beginPath();
      ctx.moveTo(t * 10, 14);
      ctx.quadraticCurveTo(t * 12 + Math.sin(time * 9 + t) * 10, 34, t * 14, 48);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, -2, 32, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCartoonEye(ctx, -11, -4, 8, false, true);
    drawCartoonEye(ctx, 11, -4, 8, false, true);
  } else if (a.kind === 'gus') {
    // Hungry bloated Gus with giant open mouth!
    const swell = 1 + a.gusFoodEaten * 0.05;
    ctx.scale(swell, swell);
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(14, 8, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCartoonEye(ctx, 8, -12, 8, false, false);
    drawCartoonEye(ctx, -8, -10, 6, false, false);
  } else {
    // Sylvester, Balrog, Destructor, Ulysses, Mini-Sylvester
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Horns / Spikes / Armor
    ctx.fillStyle = stats.accent;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.65);
    ctx.lineTo(-r * 0.2, -r * 1.15);
    ctx.lineTo(0, -r * 0.72);
    ctx.lineTo(r * 0.3, -r * 1.15);
    ctx.lineTo(r * 0.55, -r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Big menacing fangs
    ctx.fillStyle = '#ffffff';
    for (let t = 0; t < 4; t++) {
      ctx.beginPath();
      ctx.moveTo(4 + t * 6, 8);
      ctx.lineTo(7 + t * 6, 18);
      ctx.lineTo(10 + t * 6, 8);
      ctx.closePath();
      ctx.fill();
    }

    if (a.kind === 'ulysses') {
      // Giant Cyclops Eye!
      drawCartoonEye(ctx, 10, -8, 13, false, true);
    } else {
      drawCartoonEye(ctx, 12, -8, 8, false, true);
      drawCartoonEye(ctx, -2, -10, 6, false, true);
    }
  }
  ctx.restore();

  // Always show HP bar for Cyrax, Gus hunger meter, or when Blip is active / alien damaged
  if (showHp || a.hp < a.maxHp || a.kind === 'gus') {
    ctx.save();
    const bw = a.kind === 'cyrax' ? 120 : 66;
    const bx = a.x - bw * 0.5;
    const by = a.y - r - 20;
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    roundRect(ctx, bx, by, bw, 9, 4);
    ctx.fill();
    const ratio =
      a.kind === 'gus'
        ? Math.min(1, a.gusFoodEaten / a.gusFoodToBurst)
        : Math.max(0, a.hp / a.maxHp);
    ctx.fillStyle =
      a.kind === 'gus'
        ? '#facc15'
        : a.kind === 'psychosquid' && a.psychoRed
        ? '#ef4444'
        : '#4ade80';
    roundRect(ctx, bx + 1, by + 1, (bw - 2) * ratio, 7, 3);
    ctx.fill();

    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(stats.name, a.x, by - 4);
    ctx.restore();
  }
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: GameState['projectiles'][number], time: number): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.kind === 'missile') {
    ctx.rotate(Math.atan2(p.vy, p.vx));
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2;
    roundRect(ctx, -14, -6, 26, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-16, 0, 5 + Math.sin(time * 28) * 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ulysses glowing energy orb
    const r = 13 + Math.sin(time * 12) * 2;
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCartoonEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  dead: boolean,
  fierce: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  if (dead) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.7);
    ctx.lineTo(r * 0.7, r * 0.7);
    ctx.moveTo(r * 0.7, -r * 0.7);
    ctx.lineTo(-r * 0.7, r * 0.7);
    ctx.stroke();
  } else {
    ctx.fillStyle = fierce ? '#fef08a' : '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fierce ? '#b91c1c' : '#0f172a';
    ctx.beginPath();
    ctx.arc(r * 0.25, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.05, -r * 0.28, r * 0.22, 0, Math.PI * 2);
    ctx.fill();

    if (fierce) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.85);
      ctx.lineTo(r, -r * 0.35);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke?: string
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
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
