import type { CapturedPhoto } from '../types/game';

export async function composeWatermarkedPhoto(
  photo: CapturedPhoto,
  includeWatermark: boolean
): Promise<string> {
  if (!includeWatermark) {
    return photo.imageDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const footerH = Math.max(64, Math.round(img.height * 0.1));
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height + footerH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(photo.imageDataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0);

      // Sleek camera filmstrip EXIF footer
      ctx.fillStyle = '#090d14';
      ctx.fillRect(0, img.height, canvas.width, footerH);

      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, img.height + 1);
      ctx.lineTo(canvas.width, img.height + 1);
      ctx.stroke();

      const pad = Math.round(canvas.width * 0.025);
      const midY = img.height + footerH / 2;

      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 ${Math.round(footerH * 0.32)}px Inter, system-ui, sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.fillText(`BILDEX 3D  •  ${photo.carName}`, pad, midY - footerH * 0.15);

      ctx.fillStyle = '#94a3b8';
      ctx.font = `500 ${Math.round(footerH * 0.23)}px monospace`;
      ctx.fillText(
        `${photo.exif.locationName}  |  ${photo.exif.weatherName}  |  Fokus ${photo.focusPercent}%  |  +${photo.spEarned} SP`,
        pad,
        midY + footerH * 0.22
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = '#38bdf8';
      ctx.font = `600 ${Math.round(footerH * 0.26)}px monospace`;
      ctx.fillText(
        `${photo.exif.focalLengthMm}mm  ${photo.exif.aperture}  ${photo.exif.shutterSpeed}  ISO ${photo.exif.iso}`,
        canvas.width - pad,
        midY
      );

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(photo.imageDataUrl);
    img.src = photo.imageDataUrl;
  });
}
