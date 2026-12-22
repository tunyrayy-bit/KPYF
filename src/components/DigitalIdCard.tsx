// src/components/DigitalIdCard.tsx
import React, { useState } from 'react';
import {
  Check,
  CreditCard,
  Download,
  Edit3,
  Link2,
  Printer,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { BrandingSettings, MemberRecord } from '../types';

interface DigitalIdCardProps {
  member: MemberRecord;
  branding: BrandingSettings;
  onEditProfile?: () => void;
  showShareLink?: boolean;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'KM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(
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

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / Math.max(1, img.height);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export async function renderDigitalIdPng(
  member: MemberRecord,
  branding: BrandingSettings
): Promise<string> {
  const W = 1012;
  const H = 638;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Card rounded outer clip
  roundRectPath(ctx, 0, 0, W, H, 34);
  ctx.save();
  ctx.clip();

  // Deep navy base gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#07131D');
  bg.addColorStop(0.65, '#091722');
  bg.addColorStop(1, '#0D2922');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top-right emerald radial glow
  const glow = ctx.createRadialGradient(W - 110, 40, 20, W - 110, 40, 380);
  glow.addColorStop(0, 'rgba(11, 110, 79, 0.34)');
  glow.addColorStop(1, 'rgba(11, 110, 79, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Top official gold accent band
  const goldGrad = ctx.createLinearGradient(0, 0, W, 0);
  goldGrad.addColorStop(0, '#0B6E4F');
  goldGrad.addColorStop(0.35, '#E5A928');
  goldGrad.addColorStop(1, '#0B6E4F');
  ctx.fillStyle = goldGrad;
  ctx.fillRect(0, 0, W, 12);

  // Header divider line
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(52, 134);
  ctx.lineTo(W - 52, 134);
  ctx.stroke();

  // Load logo & member photo in parallel
  const rawLogo = branding.logoUrl || '';
  const logoSrc =
    !rawLogo || rawLogo.includes('NEW_UPDATED_LOGO_7b984e82.jpeg')
      ? '/assets/aistudio/kpyf_logo_transparent.png'
      : rawLogo;
  const [logoImg, photoImg] = await Promise.all([
    loadImage(logoSrc),
    member.photoDataUrl ? loadImage(member.photoDataUrl) : Promise.resolve(null),
  ]);

  // Standalone Logo (no circle clip, no outer border ring)
  if (logoImg) {
    const maxLW = 96;
    const maxLH = 92;
    const ratio = Math.min(maxLW / Math.max(1, logoImg.width), maxLH / Math.max(1, logoImg.height));
    const lw = logoImg.width * ratio;
    const lh = logoImg.height * ratio;
    const lx = 50 + (maxLW - lw) / 2;
    const ly = 26 + (maxLH - lh) / 2;
    ctx.drawImage(logoImg, lx, ly, lw, lh);
  }

  // Organisation Title & Motto
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(branding.orgName || 'Kwara Progressive Youth Forum', 162, 70);

  ctx.fillStyle = '#E5A928';
  ctx.font = '600 18px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(branding.motto || 'Unity · Youth · Progress', 162, 100);

  // Right header label
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '700 15px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('OFFICIAL DIGITAL ID', W - 52, 68);
  ctx.fillStyle = member.status === 'approved' ? '#34D399' : '#FCD34D';
  ctx.font = '600 14px ui-monospace, monospace';
  ctx.fillText(member.status.toUpperCase(), W - 52, 94);
  ctx.textAlign = 'left';

  // Member photo box
  const px = 52;
  const py = 172;
  const pw = 178;
  const ph = 198;
  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.clip();
  if (photoImg) {
    drawCoverImage(ctx, photoImg, px, py, pw, ph);
  } else {
    ctx.fillStyle = '#14332C';
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = '#6EE7B7';
    ctx.font = '700 58px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitials(member.fullName), px + pw / 2, py + ph / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
  roundRectPath(ctx, px, py, pw, ph, 20);
  ctx.strokeStyle =
    member.status === 'approved' ? 'rgba(52,211,153,0.65)' : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Member identity details
  const tx = 264;
  ctx.fillStyle = '#E5A928';
  ctx.font = '700 28px ui-monospace, Menlo, monospace';
  ctx.fillText(member.memberCode, tx, 214);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 38px "Plus Jakarta Sans", Arial, sans-serif';
  const nameLines = wrapText(ctx, member.fullName.toUpperCase(), W - tx - 52, 2);
  let ny = 264;
  for (const line of nameLines) {
    ctx.fillText(line, tx, ny);
    ny += 44;
  }

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 21px "Plus Jakarta Sans", Arial, sans-serif';
  const catLines = wrapText(ctx, member.category, W - tx - 52, 2);
  let cy = Math.max(ny + 4, 314);
  for (const line of catLines) {
    ctx.fillText(line, tx, cy);
    cy += 28;
  }

  // Metadata divider
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(52, 412);
  ctx.lineTo(W - 52, 412);
  ctx.stroke();

  // 2x2 grid metadata
  const drawField = (label: string, value: string, x: number, y: number, color = '#FFFFFF', mono = false) => {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 15px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(label, x, y);
    ctx.fillStyle = color;
    ctx.font = mono
      ? '700 20px ui-monospace, Menlo, monospace'
      : '700 21px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(value, x, y + 30);
  };

  drawField('LGA / State', `${member.lga}, ${member.stateOfOrigin}`, 52, 452);
  drawField(
    'Membership Status',
    member.status.toUpperCase(),
    520,
    452,
    member.status === 'approved' ? '#6EE7B7' : member.status === 'pending' ? '#FCD34D' : '#FDA4AF'
  );
  drawField('Renewal Cycle', member.renewalDueDate || '2027-12-31', 52, 526, '#FFFFFF', true);
  drawField(
    'Reg. Reference',
    branding.registrationNo || 'KW/MSYD/GRO/61/VOL.II/026/001',
    520,
    526,
    '#E2E8F0',
    true
  );

  // Footer band
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(0, H - 54, W, 54);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 15px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    `Kwara Progressive Youth Forum · Adewole, Ilorin, Kwara State, Nigeria`,
    52,
    H - 21
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E5A928';
  ctx.font = '600 14px ui-monospace, monospace';
  ctx.fillText(`VERIFY: ${member.memberCode}`, W - 52, H - 21);
  ctx.textAlign = 'left';

  ctx.restore();

  // Subtle card border
  roundRectPath(ctx, 1.5, 1.5, W - 3, H - 3, 33);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

export const DigitalIdCard: React.FC<DigitalIdCardProps> = ({
  member,
  branding,
  onEditProfile,
  showShareLink = true,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const isApproved = member.status === 'approved';
  const statusTextColor = isApproved
    ? 'text-emerald-300'
    : member.status === 'pending'
      ? 'text-amber-300'
      : 'text-rose-300';

  const handleSavePng = async () => {
    setDownloading(true);
    setDownloadMsg(null);
    try {
      const dataUrl = await renderDigitalIdPng(member, branding);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `KPYF-Digital-ID-${member.memberCode}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setDownloadMsg(`Saved KPYF-Digital-ID-${member.memberCode}.png`);
    } catch {
      setDownloadMsg('Could not generate image. Try Print / Save PDF below.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    document.body.classList.add('printing-digital-id');
    const cleanup = () => {
      document.body.classList.remove('printing-digital-id');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    // Fallback cleanup in case afterprint does not fire in embedded views
    window.setTimeout(cleanup, 2500);
  };

  const handleCopyUpdateLink = async () => {
    const url = `${window.location.origin}/?page=membership&tab=update`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setDownloadMsg(url);
    }
  };

  return (
    <div className="space-y-4">
      {/* Official Digital Membership ID Card */}
      <div
        id="print-id-target"
        className="relative overflow-hidden bg-gradient-to-br from-[#07131D] via-[#091722] to-[#0D2922] text-white rounded-xl border border-slate-700/80 shadow-lg print-only-card"
      >
        {/* Top emerald-gold bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0B6E4F] via-[#E5A928] to-[#0B6E4F]" />

        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={
                  !branding.logoUrl || branding.logoUrl.includes('NEW_UPDATED_LOGO_7b984e82.jpeg')
                    ? '/assets/aistudio/kpyf_logo_transparent.png'
                    : branding.logoUrl
                }
                alt="KPYF Logo"
                referrerPolicy="no-referrer"
                className="w-16 h-16 object-contain shrink-0"
              />
              <div className="min-w-0">
                <p className="font-serif text-base font-bold leading-tight truncate">
                  {branding.orgName}
                </p>
                <p className="text-[11px] text-[#E5A928] truncate">{branding.motto}</p>
              </div>
            </div>
            <div className="flex flex-col items-end shrink-0">
              <CreditCard className="w-5 h-5 text-[#E5A928]" />
              <span className="text-[9px] uppercase tracking-widest text-slate-300 mt-0.5 font-semibold">
                Digital ID
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {member.photoDataUrl ? (
              <img
                src={member.photoDataUrl}
                alt={member.fullName}
                className={`w-20 h-24 rounded-lg object-cover border-2 shrink-0 ${
                  isApproved ? 'border-emerald-400/70' : 'border-white/25'
                }`}
              />
            ) : (
              <div className="w-20 h-24 rounded-lg bg-[#14332C] border border-emerald-400/30 flex flex-col items-center justify-center shrink-0">
                <UserCheck className="w-7 h-7 text-emerald-300 mb-1" />
                <span className="text-[10px] font-mono text-emerald-200/90">
                  {getInitials(member.fullName)}
                </span>
              </div>
            )}
            <div className="space-y-1 min-w-0">
              <p className="font-mono text-sm font-bold text-[#E5A928] tabular-nums">
                {member.memberCode}
              </p>
              <h3 className="text-lg font-extrabold tracking-tight uppercase leading-tight break-words">
                {member.fullName}
              </h3>
              <p className="text-xs text-slate-300 leading-snug">{member.category}</p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-white/15">
            <div>
              <dt className="text-slate-400">LGA / State</dt>
              <dd className="font-medium mt-0.5">
                {member.lga}, {member.stateOfOrigin}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Membership Status</dt>
              <dd className={`font-semibold uppercase mt-0.5 inline-flex items-center gap-1 ${statusTextColor}`}>
                {isApproved && <ShieldCheck className="w-3.5 h-3.5" />}
                <span>{member.status}</span>
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Renewal Cycle</dt>
              <dd className="font-mono mt-0.5 tabular-nums">{member.renewalDueDate || '2027-12-31'}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Reg. Reference</dt>
              <dd className="font-mono text-[10px] mt-0.5 break-all">{branding.registrationNo}</dd>
            </div>
          </dl>
        </div>

        <div className="px-6 py-2.5 bg-black/30 flex items-center justify-between text-[10px] text-slate-300">
          <span>Adewole, Ilorin, Kwara State</span>
          <span className="font-mono text-[#E5A928] tabular-nums">VERIFY: {member.memberCode}</span>
        </div>
      </div>

      {/* Caption only visible when printing */}
      <p id="print-id-caption" className="hidden text-[10px] text-slate-600 font-sans">
        Official Digital Membership Card · {branding.orgName} · Head Office: {branding.headOffice}
      </p>

      {/* Primary Save & Print Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 no-print">
        <button
          type="button"
          onClick={handleSavePng}
          disabled={downloading}
          className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-xs font-semibold transition-colors disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          <span>{downloading ? 'Preparing Card...' : 'Save ID as Image (PNG)'}</span>
        </button>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-[#CBD5CF] bg-white text-xs font-semibold text-[#0F1F2E] hover:bg-[#F3F6F4] transition-colors"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save as PDF</span>
        </button>
      </div>

      {/* Secondary Quick Actions */}
      <div className="flex flex-wrap items-center gap-2 no-print">
        {onEditProfile && (
          <button
            type="button"
            onClick={onEditProfile}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[#E2E7E3] bg-[#F8F9F7] hover:bg-white text-xs font-semibold text-[#0B6E4F] transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Update Photo &amp; Details</span>
          </button>
        )}

        {showShareLink && (
          <button
            type="button"
            onClick={handleCopyUpdateLink}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[#E2E7E3] bg-[#F8F9F7] hover:bg-white text-xs font-semibold text-[#0F1F2E] transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#0B6E4F]" />
                <span className="text-[#0B6E4F]">Portal Link Copied</span>
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5 text-[#5A6B62]" />
                <span>Copy Member Update Link</span>
              </>
            )}
          </button>
        )}
      </div>

      {downloadMsg && (
        <p className="text-[11px] text-[#0B6E4F] font-medium no-print break-all">{downloadMsg}</p>
      )}
    </div>
  );
};
