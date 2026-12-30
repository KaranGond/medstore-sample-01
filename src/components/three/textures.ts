import * as THREE from "three";

export function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      8,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, "rgba(11, 31, 35, 0.28)");
    grad.addColorStop(0.45, "rgba(11, 31, 35, 0.11)");
    grad.addColorStop(0.75, "rgba(11, 31, 35, 0.03)");
    grad.addColorStop(1, "rgba(11, 31, 35, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createGlowParticleTexture(colorHex = "#2DD4BF"): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.28, colorHex);
    grad.addColorStop(0.65, "rgba(13, 148, 136, 0.18)");
    grad.addColorStop(1, "rgba(13, 148, 136, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface LabelOptions {
  name: string;
  brand: string;
  dosage: string;
  packSize: string;
  sku: string;
  accentColor: string;
  requiresRx?: boolean;
  wrap?: boolean;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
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

export function createProductLabelTexture(
  options: LabelOptions
): THREE.CanvasTexture {
  const width = options.wrap ? 1024 : 768;
  const height = options.wrap ? 512 : 960;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Base crisp matte white stock
    ctx.fillStyle = "#FBFDFC";
    ctx.fillRect(0, 0, width, height);

    // Subtle clinical grid lines
    ctx.strokeStyle = "rgba(11, 31, 35, 0.04)";
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    const accent = options.accentColor || "#0D9488";

    if (options.wrap) {
      // Wrap label for bottle/dropper centered around front face (middle third)
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, width, 46);
      ctx.fillRect(0, height - 22, width, 22);

      const cx = width / 2;
      // Brand line
      ctx.fillStyle = accent;
      ctx.font = "700 22px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText((options.brand || "MEDAURA LABS").toUpperCase(), cx, 118);

      // Tiny medical cross emblem
      ctx.fillStyle = accent;
      ctx.fillRect(cx - 210, 96, 8, 28);
      ctx.fillRect(cx - 220, 106, 28, 8);

      // Rx badge
      if (options.requiresRx) {
        drawRoundedRect(ctx, cx + 150, 88, 70, 34, 8);
        ctx.fillStyle = "#E11D48";
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "800 18px system-ui, sans-serif";
        ctx.fillText("Rx", cx + 185, 112);
      }

      // Product Name
      ctx.fillStyle = "#0B1F23";
      ctx.font = "700 46px system-ui, -apple-system, sans-serif";
      const lines = wrapTextLines(ctx, options.name || "Medicine", 430, 2);
      lines.forEach((line, i) => {
        ctx.fillText(line, cx, 195 + i * 54);
      });

      // Dosage pill
      const dosageY = 195 + lines.length * 54 + 26;
      const dosageText = options.dosage || "Clinical Formula";
      ctx.font = "700 24px system-ui, -apple-system, sans-serif";
      const pillW = Math.min(360, ctx.measureText(dosageText).width + 48);
      drawRoundedRect(ctx, cx - pillW / 2, dosageY - 28, pillW, 46, 23);
      ctx.fillStyle = "#E6F4F1";
      ctx.fill();
      ctx.fillStyle = "#0B1F23";
      ctx.fillText(dosageText, cx, dosageY + 3);

      // Pack size + SKU
      ctx.fillStyle = "#526B70";
      ctx.font = "600 20px system-ui, -apple-system, sans-serif";
      ctx.fillText(options.packSize || "", cx, height - 86);
      ctx.font = "500 16px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(`SKU: ${options.sku || "MED-001"}`, cx, height - 52);

      // Subtle side barcode blocks
      ctx.fillStyle = "#0B1F23";
      for (let i = 0; i < 20; i++) {
        const bw = (i * 7) % 3 === 0 ? 5 : 2;
        ctx.fillRect(62 + i * 8, height - 130, bw, 68);
      }
      ctx.fillStyle = "#526B70";
      ctx.font = "500 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("GMP CERTIFIED", 62, 118);
      ctx.fillText("STORE BELOW 25°C", 62, 146);
      ctx.fillText("QUALITY VERIFIED", 62, 174);
    } else {
      // Front face for Carton Box / Tube
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, width, 110);

      // Top white cross mark inside accent header
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(68, 30, 14, 50);
      ctx.fillRect(50, 48, 50, 14);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 28px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText((options.brand || "MEDAURA LABS").toUpperCase(), 126, 65);

      if (options.requiresRx) {
        drawRoundedRect(ctx, width - 150, 32, 92, 46, 12);
        ctx.fillStyle = "#E11D48";
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "800 26px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Rx", width - 104, 64);
      }

      // Vertical thin clinical rule
      ctx.fillStyle = accent;
      ctx.fillRect(56, 190, 10, 210);

      ctx.textAlign = "left";
      ctx.fillStyle = "#0B1F23";
      ctx.font = "800 72px system-ui, -apple-system, sans-serif";
      const lines = wrapTextLines(ctx, options.name || "Medicine", width - 150, 3);
      lines.forEach((line, i) => {
        ctx.fillText(line, 92, 260 + i * 82);
      });

      const badgeY = Math.max(490, 260 + lines.length * 82 + 40);
      drawRoundedRect(ctx, 56, badgeY, width - 112, 88, 22);
      ctx.fillStyle = "#EEF6F5";
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#0B1F23";
      ctx.font = "700 34px system-ui, -apple-system, sans-serif";
      ctx.fillText(options.dosage || "Clinical Grade", 90, badgeY + 56);

      ctx.fillStyle = "#4B6368";
      ctx.font = "600 28px system-ui, -apple-system, sans-serif";
      ctx.fillText(options.packSize || "Sealed Pharmacy Pack", 56, height - 200);

      // Divider
      ctx.fillStyle = "#D8E5E3";
      ctx.fillRect(56, height - 156, width - 112, 2);

      // Barcode
      ctx.fillStyle = "#0B1F23";
      for (let i = 0; i < 34; i++) {
        const bw = (i * 5 + 3) % 4 === 0 ? 6 : 2.5;
        ctx.fillRect(56 + i * 9, height - 122, bw, 62);
      }

      ctx.textAlign = "right";
      ctx.fillStyle = "#5B7479";
      ctx.font = "600 20px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(options.sku || "MED-001", width - 56, height - 86);
      ctx.font = "600 18px system-ui, sans-serif";
      ctx.fillStyle = accent;
      ctx.fillText("PHARMACIST VERIFIED", width - 56, height - 58);

      // Bottom band
      ctx.fillStyle = accent;
      ctx.fillRect(0, height - 24, width, 24);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createDeviceScreenTexture(
  name: string,
  accentColor: string
): THREE.CanvasTexture {
  const width = 512;
  const height = 384;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#07161B";
    ctx.fillRect(0, 0, width, height);

    const isThermo = /thermo|temp|scan/i.test(name);
    const accent = accentColor || "#2DD4BF";

    ctx.fillStyle = accent;
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.fillText(isThermo ? "IR TEMP" : "SpO₂ %", 34, 58);

    ctx.fillStyle = "#F0FDFA";
    ctx.font = "800 112px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText(isThermo ? "98.4" : "98", 32, 184);

    if (isThermo) {
      ctx.fillStyle = "#5EEAD4";
      ctx.font = "700 44px system-ui, sans-serif";
      ctx.fillText("°F", 336, 134);
    } else {
      ctx.fillStyle = "#38BDF8";
      ctx.font = "700 22px system-ui, sans-serif";
      ctx.fillText("PR bpm", 308, 58);
      ctx.fillStyle = "#E0F2FE";
      ctx.font = "700 74px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("72", 306, 146);
    }

    // Pulse waveform
    ctx.strokeStyle = "#2DD4BF";
    ctx.lineWidth = 5;
    ctx.beginPath();
    const pts = [
      [24, 286],
      [96, 286],
      [126, 232],
      [152, 336],
      [178, 250],
      [204, 286],
      [288, 286],
      [318, 224],
      [344, 338],
      [370, 254],
      [398, 286],
      [488, 286],
    ];
    pts.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.fillStyle = "rgba(94, 234, 212, 0.72)";
    ctx.font = "600 18px system-ui, sans-serif";
    ctx.fillText("NORMAL · READY", 34, 354);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
