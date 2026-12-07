import { avatarText } from '../lib/format';
import { cn } from '../lib/cn';

interface AvatarProps {
  nickname: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = {
  sm: 'h-7 w-7 text-[12px]',
  md: 'h-9 w-9 text-[14px]',
  lg: 'h-12 w-12 text-[18px]',
};

export function Avatar({
  nickname,
  color,
  size = 'md',
  className,
}: AvatarProps) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-semibold text-white shadow-sm',
        sizeClasses[size],
        className,
      )}
      style={{ backgroundColor: color }}
      aria-label={nickname}
    >
      {avatarText(nickname)}
    </div>
  );
}
