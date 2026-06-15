import React from 'react';
import { cn } from '../utils/utils';

interface TileProps {
  key?: React.Key;
  value: [number, number];
  isPlayable?: boolean;
  onClick?: () => void;
  orientation?: 'vertical' | 'horizontal';
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  flipped?: boolean;
  cardBack?: 'zinc' | 'blue' | 'red' | 'wood' | 'gold' | 'ivory';
}

const dotPositions = {
  0: [],
  1: ['center'],
  2: ['top-left', 'bottom-right'],
  3: ['top-left', 'center', 'bottom-right'],
  4: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
  5: ['top-left', 'top-right', 'center', 'bottom-left', 'bottom-right'],
  6: ['top-left', 'top-right', 'middle-left', 'middle-right', 'bottom-left', 'bottom-right']
};

export function DominoDot({ position, size = 'md' }: { key?: React.Key, position: string, size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass = {
    sm: 'w-[5px] h-[5px]',
    md: 'w-2 h-2',
    lg: 'w-3 h-3'
  }[size];

  const posClass = {
    'center': 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
    'top-left': 'top-[22%] left-[22%]',
    'top-right': 'top-[22%] right-[22%]',
    'middle-left': 'top-1/2 left-[22%] -translate-y-1/2',
    'middle-right': 'top-1/2 right-[22%] -translate-y-1/2',
    'bottom-left': 'bottom-[22%] left-[22%]',
    'bottom-right': 'bottom-[22%] right-[22%]',
  }[position];

  return (
    <div className={cn("absolute rounded-full bg-black shadow-inner", sizeClass, posClass)} />
  );
}

export function DominoHalf({ value, size = 'md' }: { value: number, size?: 'sm' | 'md' | 'lg' }) {
  const dots = dotPositions[value as keyof typeof dotPositions] || [];
  
  return (
    <div className="relative flex-1 w-full h-full flex items-center justify-center">
      {dots.map((pos, i) => (
        <DominoDot key={i} position={pos} size={size} />
      ))}
    </div>
  );
}

export default function DominoTile({ 
  value, 
  isPlayable = false, 
  onClick, 
  orientation = 'vertical', 
  className,
  size = 'md',
  flipped = false,
  cardBack = 'zinc'
}: TileProps) {
  const [top, bottom] = flipped ? [value[1], value[0]] : [value[0], value[1]];

  const dimensions = {
    // using strictly fixed sizing to ensure algorithmic precision aligns with rendering
    sm: orientation === 'vertical' ? 'w-[32px] h-[64px]' : 'w-[64px] h-[32px]',
    md: orientation === 'vertical' ? 'w-[48px] h-[96px]' : 'w-[96px] h-[48px]',
    lg: orientation === 'vertical' ? 'w-[64px] h-[128px]' : 'w-[128px] h-[64px]',
  }[size];

  const designClass = {
    zinc: 'bg-white',
    blue: 'bg-blue-100',
    red: 'bg-red-50',
    wood: 'bg-[#e5d3b3]',
    gold: 'bg-gradient-to-br from-yellow-200 via-yellow-400 to-yellow-600',
    ivory: 'bg-stone-100 border-zinc-200'
  }[cardBack];

  const content = (
    <div className={cn(
      "flex rounded-lg",
      designClass,
      isPlayable && !!onClick ? "border-2 border-emerald-500 shadow-[0_10px_40px_rgba(16,185,129,0.3)]" : "border-2 border-zinc-800 shadow-[0_10px_30px_rgba(0,0,0,0.5)]",
      orientation === 'vertical' ? 'flex-col' : 'flex-row',
      dimensions,
      (!isPlayable && !!onClick) && "opacity-80"
    )}>
      <div className={cn("flex-1 relative")}>
        <DominoHalf value={top} size={size} />
      </div>
      <div className={cn(
        "bg-black/20",
        orientation === 'vertical' ? 'h-[2px] mx-1' : 'w-[2px] my-1'
      )}></div>
      <div className="flex-1 relative">
        <DominoHalf value={bottom} size={size} />
      </div>
    </div>
  );

  return (
    <div
      onClick={isPlayable ? onClick : undefined}
      className={cn(
        "relative rounded-lg transition-all duration-300 transform",
        isPlayable && "cursor-pointer hover:-translate-y-8 z-40 hover:z-50",
        !isPlayable && !!onClick && "cursor-not-allowed",
        className,
        // Optional active bump
        isPlayable && !!onClick && "-translate-y-4" 
      )}
    >
      {content}
    </div>
  );
}
