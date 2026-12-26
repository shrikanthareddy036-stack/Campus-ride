import React, { useState } from 'react';
import { getInitials } from '../utils/rides';
import { isSafeImageUrl } from '../utils/validation';

interface UserAvatarProps {
  name: string;
  photo?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-[11px]',
  md: 'w-11 h-11 text-xs',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  photo,
  size = 'sm',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const validPhoto = !failed && isSafeImageUrl(photo);

  if (validPhoto && photo) {
    return (
      <img
        src={photo}
        alt={`${name} face photo`}
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 shrink-0 ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${SIZE_CLASSES[size]} rounded-full bg-zinc-900 dark:bg-zinc-200 text-white dark:text-zinc-900 font-bold flex items-center justify-center shrink-0 ${className}`}
    >
      {getInitials(name)}
    </span>
  );
};
