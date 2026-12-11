import React, { useState } from 'react';

interface PixelSpriteProps {
  src: string;
  alt: string;
  size?: number;
  className?: string;
}

export const PixelSprite: React.FC<PixelSpriteProps> = ({
  src,
  alt,
  size = 32,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) return null;

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`pixel-sprite ${className}`.trim()}
      style={{ width: size, height: size }}
    />
  );
};
