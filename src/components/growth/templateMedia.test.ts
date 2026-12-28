import { expect, test, vi } from 'vitest';
import { toast } from 'sonner';
import { uploadMedia } from './templateMedia';

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

test('attachment checks use decoded bytes and exclude links', () => {
  const mb = 1048576;
  const limits = { file_mb: 10, total_mb: 15 };
  const read = vi.spyOn(FileReader.prototype, 'readAsDataURL').mockImplementation(() => {});
  const upload = (size: number, media: {url:string}[] = []) =>
    uploadMedia({ size, type: 'application/pdf' } as File, media, vi.fn(), vi.fn(), limits);
  try {
    upload(10 * mb, [{ url: 'https://example.com/file' }]);
    expect(read).toHaveBeenCalledTimes(1);
    upload(10 * mb + 1);
    expect(toast.error).toHaveBeenCalledWith('Each attachment must be 10 MB or less');
    const media = [{ url: 'data:application/pdf;base64,' + btoa('a'.repeat(5 * mb)) }];
    upload(10 * mb, media);
    expect(read).toHaveBeenCalledTimes(2);
    media.push({ url: 'data:application/pdf;base64,YQ==' });
    upload(10 * mb, media);
    expect(toast.error).toHaveBeenCalledWith('Attachments must total 15 MB or less');
    expect(read).toHaveBeenCalledTimes(2);
  } finally {
    read.mockRestore();
  }
});
