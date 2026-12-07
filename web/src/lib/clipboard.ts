import { toast } from 'sonner';

export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success('已复制');
  } catch {
    toast('复制失败，请手动选择文本');
  }
}
