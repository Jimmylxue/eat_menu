import { useState } from 'react';
import type { DishCategory } from '@eatmenu/shared';
import { cn } from '../lib/cn';
import { imageUrl } from '../lib/format';
import { DishPlaceholder } from './DishPlaceholder';

interface DishImageProps {
  category: DishCategory;
  name: string;
  imagePath: string | null;
  className?: string;
  imgClassName?: string;
}

export function DishImage({
  category,
  name,
  imagePath,
  className,
  imgClassName,
}: DishImageProps) {
  const [failed, setFailed] = useState(false);
  const url = imageUrl(imagePath);

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-apricot-soft',
        className,
      )}
    >
      {url && !failed ? (
        <img
          src={url}
          alt={name}
          loading="lazy"
          className={cn(
            'h-full w-full object-cover',
            imgClassName,
          )}
          onError={() => setFailed(true)}
        />
      ) : (
        <DishPlaceholder category={category} name={name} />
      )}
    </div>
  );
}
