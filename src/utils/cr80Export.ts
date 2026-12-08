import type { EmployeeRecord } from '../types/employee.ts';
import { DEFAULT_PRINCIPLE_EMPLOYER } from './employeeLogic.ts';
import { generateVerificationMatrix } from './qrMatrix.ts';

const COMPANY_LOGO_SRC = '/assets/aistudio/Screenshot_from_2026-12-08_22-32-22_b434ef8a.png';

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return null;
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = src;
    });
  } catch {
    return null;
  }
}

function drawLogoOnWhite(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const off = document.createElement('canvas');
  off.width = dw;
  off.height = dh;
  const octx = off.getContext('2d');
  if (!octx) {
    ctx.drawImage(logoImg, dx, dy, dw, dh);
    return;
  }
  octx.drawImage(logoImg, 0, 0, dw, dh);
  const frame = octx.getImageData(0, 0, dw, dh);
  const d = frame.data;
  // Normalize neutral gray studio backdrop to pure white so logo blends cleanly
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (lum > 188 && spread < 18) {
      d[i] = 255;
      d[i + 1] = 255;
      d[i + 2] = 255;
    }
  }
  octx.putImageData(frame, 0, 0);
  ctx.drawImage(off, dx, dy);
}

function drawWrappedFieldRow(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  xLabel: number,
  xColon: number,
  xVal: number,
  y: number,
  maxLabelWidth: number,
  lineHeight: number,
  valueMono = false
): number {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 18px "DM Sans", sans-serif';

  const words = label.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxLabelWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  lines.forEach((line, idx) => {
    ctx.fillText(line, xLabel, y + idx * lineHeight);
  });

  ctx.font = '700 18px "DM Sans", sans-serif';
  ctx.fillText(':', xColon, y);

  ctx.font = valueMono
    ? '600 18px "JetBrains Mono", monospace'
    : '500 18px "DM Sans", sans-serif';
  ctx.fillText(value, xVal, y, 638 - xVal - 36);

  return y + Math.max(1, lines.length) * lineHeight + 9;
}

export async function exportCr80CardPng(
  employee: EmployeeRecord,
  side: 'front' | 'back'
): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = 638; // 54 mm @ 300 DPI
  canvas.height = 1011; // 85.6 mm @ 300 DPI
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas rendering context unavailable.');

  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  const logoImg = await loadImage(COMPANY_LOGO_SRC);

  if (side === 'front') {
    // Top-Left Company Legal Name
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 25px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ARCOS SKILL', 36, 56);
    ctx.fillText('MANAGEMENT', 36, 86);
    ctx.fillText('SERVICES PVT. LTD.', 36, 116);

    // Top-Right Official Company Logo
    if (logoImg) {
      const lw = 152;
      const lh = Math.round((logoImg.naturalHeight / logoImg.naturalWidth) * lw) || 84;
      drawLogoOnWhite(ctx, logoImg, W - lw - 36, 32, lw, lh);
    }

    // Centered Rectangular 35x45 mm Portrait Box
    const pw = 186;
    const ph = 238;
    const px = Math.round((W - pw) / 2);
    const py = 156;

    const portraitImg = await loadImage(employee.photoData);
    if (portraitImg) {
      const targetRatio = pw / ph;
      const srcRatio = portraitImg.naturalWidth / portraitImg.naturalHeight;
      let sx = 0;
      let sy = 0;
      let sw = portraitImg.naturalWidth;
      let sh = portraitImg.naturalHeight;
      if (srcRatio > targetRatio) {
        sw = portraitImg.naturalHeight * targetRatio;
        sx = (portraitImg.naturalWidth - sw) / 2;
      } else {
        sh = portraitImg.naturalWidth / targetRatio;
        sy = (portraitImg.naturalHeight - sh) * 0.35;
      }
      ctx.drawImage(portraitImg, sx, sy, sw, sh, px, py, pw, ph);
    } else {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(px, py, pw, ph);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 18px "DM Sans", sans-serif';
      ctx.fillText('35 × 45 mm', W / 2, py + ph / 2);
    }

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    ctx.strokeRect(px, py, pw, ph);

    // 10 Reference-Aligned Colon-Separated Rows
    let y = 444;
    const rows: [string, string, boolean][] = [
      ['Name of Principle Employer', employee.principleEmployer || DEFAULT_PRINCIPLE_EMPLOYER, false],
      ['Name of the Employee', employee.name, false],
      ['Designation', employee.designation, false],
      ['Employee ID', employee.id, true],
      ['Gender', employee.gender || 'Male', false],
      ['Casper ID', employee.vendorId, true],
      ['Date of Joining', employee.doj, true],
      ['Emergency Contact', employee.emergency, true],
      ['Department', employee.dept, false],
      ['Blood Group', employee.bloodGroup, true],
    ];

    for (const [label, val, mono] of rows) {
      y = drawWrappedFieldRow(ctx, label, val, 36, 272, 290, y, 224, 24, mono);
    }

    // Bottom-Right Circular Stamp & Signature + Caption
    const stampCx = W - 154;
    const stampCy = H - 96;
    ctx.save();
    ctx.strokeStyle = 'rgba(51, 78, 140, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(stampCx, stampCy, 28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(stampCx, stampCy, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(51, 78, 140, 0.85)';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ARCOS', stampCx, stampCy + 3);

    // Ink Signature Stroke
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(stampCx + 18, stampCy + 8);
    ctx.bezierCurveTo(stampCx + 28, stampCy - 18, stampCx + 42, stampCy + 16, stampCx + 56, stampCy - 8);
    ctx.bezierCurveTo(stampCx + 66, stampCy - 20, stampCx + 76, stampCy + 8, stampCx + 94, stampCy - 6);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 15px "DM Sans", sans-serif';
    ctx.fillText('Seal & Stamp of', W - 118, H - 46);
    ctx.fillText('Issuing Authority', W - 118, H - 26);
  } else {
    // Back Side CR80 (Matching White Institutional Layout)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ARCOS SKILL MANAGEMENT', 36, 54);
    ctx.fillText('SERVICES PVT. LTD.', 36, 82);

    ctx.fillStyle = '#64748B';
    ctx.font = '600 15px "DM Sans", sans-serif';
    ctx.fillText('EMPLOYEE IDENTITY VERIFICATION', 36, 112);

    if (logoImg) {
      const lw = 128;
      const lh = Math.round((logoImg.naturalHeight / logoImg.naturalWidth) * lw) || 70;
      drawLogoOnWhite(ctx, logoImg, W - lw - 36, 30, lw, lh);
    }

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(36, 134);
    ctx.lineTo(W - 36, 134);
    ctx.stroke();

    // Details Card Box
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(36, 160, W - 72, 412);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 160, W - 72, 412);

    const backRows: [string, string, boolean][] = [
      ['Principle Employer', employee.principleEmployer || DEFAULT_PRINCIPLE_EMPLOYER, false],
      ['Employee ID', employee.id, true],
      ['Casper ID', employee.vendorId, true],
      ['Gender', employee.gender || 'Male', false],
      ['Department', employee.dept, false],
      ['Date of Joining', employee.doj, true],
      ['Blood Group', employee.bloodGroup, true],
      ['Mobile', employee.mobile, true],
      ['Emergency', employee.emergency, true],
    ];

    backRows.forEach(([label, val, mono], idx) => {
      const ry = 200 + idx * 43;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#334155';
      ctx.font = '600 17px "DM Sans", sans-serif';
      ctx.fillText(label, 56, ry);
      ctx.fillText(':', 230, ry);

      ctx.fillStyle = '#0F172A';
      ctx.font = mono
        ? '600 17px "JetBrains Mono", monospace'
        : '500 17px "DM Sans", sans-serif';
      ctx.fillText(val, 248, ry, W - 248 - 52);
    });

    // Instructions
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Company Instructions:', 36, 624);

    ctx.fillStyle = '#334155';
    ctx.font = '400 16px "DM Sans", sans-serif';
    ctx.fillText('1. This card is the property of Arcos Skill Management', 36, 656);
    ctx.fillText('   Services Pvt. Ltd. and must be displayed while on duty.', 36, 680);
    ctx.fillText('2. If found, please return to the nearest Arcos HR office.', 36, 712);

    // Bottom Divider
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(36, 760);
    ctx.lineTo(W - 36, 760);
    ctx.stroke();

    // QR Matrix
    const qrBoxSize = 152;
    const qrX = 36;
    const qrY = 796;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrX, qrY, qrBoxSize, qrBoxSize);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2;
    ctx.strokeRect(qrX, qrY, qrBoxSize, qrBoxSize);

    const matrix = generateVerificationMatrix(`ARCOS|${employee.id}|${employee.vendorId}`);
    const pad = 12;
    const cell = (qrBoxSize - pad * 2) / matrix.length;
    ctx.fillStyle = '#0F172A';
    matrix.forEach((row, r) => {
      row.forEach((on, c) => {
        if (on) {
          ctx.fillRect(
            qrX + pad + c * cell,
            qrY + pad + r * cell,
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      });
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = '500 15px "DM Sans", sans-serif';
    ctx.fillText('Scan to verify', qrX + qrBoxSize + 18, qrY + 66);
    ctx.fillText('HR Master record', qrX + qrBoxSize + 18, qrY + 88);

    // Issuing Authority Signatory
    ctx.textAlign = 'center';
    ctx.fillStyle = '#334E8C';
    ctx.font = 'italic 26px Georgia, serif';
    ctx.fillText('Arcos HR', W - 118, 888);

    ctx.strokeStyle = '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(W - 196, 906);
    ctx.lineTo(W - 40, 906);
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '600 15px "DM Sans", sans-serif';
    ctx.fillText('Issuing Authority', W - 118, 930);
  }

  const link = document.createElement('a');
  link.download = `${employee.id}_Arcos_CR80_${side}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
