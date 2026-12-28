import { toast } from 'sonner';
import type { AttachmentLimits } from '@/service/api/campaignApi';

export function uploadMedia(file: File | undefined, media: { url: string }[], setReadingFile: (reading: boolean) => void, append: (attachment: { name: string; url: string }) => void, limits: AttachmentLimits) {
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) return toast.error('Choose a PDF, PNG or JPEG file.');
  if (file.size > limits.file_mb * 1048576) return toast.error(`Each attachment must be ${limits.file_mb} MB or less`);
  const used = media.reduce((total, item) =>
    total + (item.url.startsWith('data:') ? Math.floor((item.url.split(',')[1] || '').replace(/=+$/, '').length * 3 / 4) : 0), 0);
  if (used + file.size > limits.total_mb * 1048576) return toast.error(`Attachments must total ${limits.total_mb} MB or less`);
  setReadingFile(true);
  const reader = new FileReader();
  reader.onloadend = () => setReadingFile(false);
  reader.onerror = () => toast.error('Could not read attachment');
  reader.onload = () => {
    const url = String(reader.result);
    append({ name: file.name, url });
  };
  reader.readAsDataURL(file);
}
