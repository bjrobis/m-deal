import React from 'react';
import { Card, COLOR_CONFIG, PropertyColor } from '../types/game';
import {
  ShieldAlert,
  Zap,
  DollarSign,
  Home,
  Building,
  Gift,
  RefreshCw,
  Repeat,
  ArrowRightLeft,
  Sparkles,
  ArrowLeftRight,
} from 'lucide-react';

interface CardViewProps {
  card: Card;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isDraggable?: boolean;
  isSelectable?: boolean;
  isSelected?: boolean;
  onClick?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  className?: string;
  showRentTable?: boolean;
}

export const CardView: React.FC<CardViewProps> = ({
  card,
  size = 'md',
  isDraggable = false,
  isSelectable = false,
  isSelected = false,
  onClick,
  onDragStart,
  className = '',
  showRentTable = true,
}) => {
  // Dimensions calibrated to authentic card aspect ratio
  const sizeClasses = {
    xs: 'w-16 h-24 text-[8px] p-1 rounded-md',
    sm: 'w-24 h-36 text-[9.5px] p-1.5 rounded-lg',
    md: 'w-32 h-48 text-[11px] p-2 rounded-xl',
    lg: 'w-44 h-64 text-xs p-2.5 rounded-2xl',
  }[size];

  const getColorHeader = (color?: PropertyColor) => {
    if (!color || !COLOR_CONFIG[color]) {
      return {
        bg: 'bg-slate-700',
        text: 'text-white',
        border: 'border-slate-800',
        name: 'Property',
        rents: [1, 2],
        fullSetSize: 2,
      };
    }
    const cfg = COLOR_CONFIG[color];
    return {
      bg: cfg.bgClass,
      text: cfg.textClass,
      border: cfg.borderClass,
      name: cfg.name,
      rents: cfg.rents,
      fullSetSize: cfg.fullSetSize,
    };
  };

  const colorInfo = getColorHeader(card.color || card.selectedColor);

  const getActionBadge = () => {
    switch (card.actionType) {
      case 'deal_breaker':
        return { icon: <Zap className="w-3.5 h-3.5 text-amber-300" />, headerBg: 'bg-rose-700 text-white' };
      case 'just_say_no':
        return { icon: <ShieldAlert className="w-3.5 h-3.5 text-white" />, headerBg: 'bg-amber-600 text-white' };
      case 'sly_deal':
        return { icon: <Repeat className="w-3.5 h-3.5 text-white" />, headerBg: 'bg-yellow-600 text-white' };
      case 'forced_deal':
        return { icon: <ArrowRightLeft className="w-3.5 h-3.5 text-white" />, headerBg: 'bg-cyan-700 text-white' };
      case 'debt_collector':
        return { icon: <DollarSign className="w-3.5 h-3.5 text-white" />, headerBg: 'bg-emerald-700 text-white' };
      case 'its_my_birthday':
        return { icon: <Gift className="w-3.5 h-3.5 text-white" />, headerBg: 'bg-pink-600 text-white' };
      case 'pass_go':
        return { icon: <RefreshCw className="w-3.5 h-3.5 text-white" />, headerBg: 'bg-blue-600 text-white' };
      case 'house':
        return { icon: <Home className="w-3.5 h-3.5 text-white" />, headerBg: 'bg-emerald-600 text-white' };
      case 'hotel':
        return { icon: <Building className="w-3.5 h-3.5 text-white" />, headerBg: 'bg-red-700 text-white' };
      case 'double_the_rent':
        return { icon: <Sparkles className="w-3.5 h-3.5 text-white" />, headerBg: 'bg-orange-600 text-white' };
      default:
        return { icon: null, headerBg: 'bg-slate-700 text-white' };
    }
  };

  const actionStyle = getActionBadge();

  return (
    <div
      draggable={isDraggable}
      onDragStart={onDragStart}
      onClick={onClick}
      style={{ touchAction: 'manipulation' }}
      className={`relative select-none flex flex-col justify-between transition-all duration-150 shadow-md ${sizeClasses} ${
        isSelected
          ? 'ring-4 ring-amber-400 scale-105 z-20 border-amber-400 bg-amber-50 shadow-2xl'
          : 'border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:shadow-xl'
      } ${isSelectable || onClick ? 'cursor-pointer active:scale-95' : ''} ${
        isDraggable ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
    >
      {/* Authentic Monopoly Deal Corner Currency Seal (Top-Left) */}
      <div className="absolute -top-1.5 -left-1.5 z-20">
        <div className="w-6 h-6 md:w-7 md:h-7 rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 border-2 border-white dark:border-slate-900 shadow-md flex items-center justify-center font-black font-mono text-[9px] md:text-[10px] text-slate-950">
          ${card.value}M
        </div>
      </div>

      {/* PROPERTY CARD */}
      {card.type === 'property' && (
        <div className="flex-1 flex flex-col justify-between border border-slate-300 dark:border-slate-700 rounded-sm p-1 bg-amber-50/20 dark:bg-slate-800/40">
          {/* Header Color Band */}
          <div
            className={`w-full py-1 px-1 rounded-t-sm font-black uppercase tracking-wider text-center shadow-xs border-b-2 border-black/20 ${colorInfo.bg} ${colorInfo.text}`}
          >
            <div className="text-[7.5px] md:text-[9px] font-extrabold opacity-90 truncate">
              {colorInfo.name}
            </div>
            <div className="text-[9px] md:text-[11px] font-black truncate leading-tight mt-0.5">
              {card.name}
            </div>
          </div>

          {/* Authentic Rent Table Box */}
          {size !== 'xs' && showRentTable && (
            <div className="my-1 p-1 bg-white dark:bg-slate-950 rounded-sm border border-slate-300 dark:border-slate-700 shadow-inner flex flex-col justify-center">
              <div className="text-[7.5px] font-black uppercase text-center text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-0.5 mb-0.5 tracking-wider">
                RENT
              </div>
              <div className="space-y-0.5 text-[7.5px] md:text-[8.5px] font-mono">
                {colorInfo.rents.map((rentAmount, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-slate-800 dark:text-slate-200"
                  >
                    <span>
                      {idx + 1} {card.color === 'railroad' ? 'RR' : 'Card'}
                      {idx + 1 === colorInfo.fullSetSize ? ' (Full)' : ''}
                    </span>
                    <span className="font-bold text-slate-950 dark:text-amber-300">
                      ${rentAmount}M
                    </span>
                  </div>
                ))}

                {/* House/Hotel boost if applicable */}
                {card.color !== 'railroad' && card.color !== 'utility' && (
                  <div className="pt-0.5 mt-0.5 border-t border-dashed border-slate-300 dark:border-slate-800 text-[7px] md:text-[8px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                    <span>House / Hotel</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      +$3M / +$4M
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Card Footer */}
          <div className="flex items-center justify-between text-[7px] md:text-[8px] text-slate-500 font-semibold px-0.5">
            <span className="truncate">MONOPOLY DEAL</span>
            <span className="font-mono">Set of {colorInfo.fullSetSize}</span>
          </div>
        </div>
      )}

      {/* PROPERTY WILDCARD */}
      {card.type === 'wildcard' && (
        <div className="flex-1 flex flex-col justify-between border border-slate-300 dark:border-slate-700 rounded-sm p-1 bg-amber-50/20 dark:bg-slate-800/40">
          {card.isAllColorWildcard ? (
            <div>
              <div className="w-full py-1 px-1 rounded-t-sm font-black uppercase text-center bg-gradient-to-r from-red-600 via-amber-500 via-emerald-600 via-blue-600 to-purple-600 text-white shadow-xs text-[8px] md:text-[9.5px]">
                ★ 10 COLOR WILDCARD ★
              </div>
              <div className="text-center font-extrabold text-[8px] md:text-[10px] text-slate-900 dark:text-slate-100 mt-1">
                Property Wild Card
              </div>
            </div>
          ) : (
            <div>
              {/* Dual-Color Split Header */}
              <div className="w-full flex rounded-t-sm overflow-hidden border-b-2 border-black/20 font-black text-[8px] md:text-[9.5px] uppercase shadow-xs">
                {card.wildColors?.map((c, i) => {
                  const cfg = COLOR_CONFIG[c];
                  return (
                    <div
                      key={c}
                      className={`flex-1 py-1 text-center truncate ${cfg.bgClass} ${cfg.textClass} ${
                        i === 0 ? 'border-r border-white/40' : ''
                      }`}
                    >
                      {cfg.name}
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-center gap-1 text-center font-extrabold text-[8px] md:text-[9.5px] text-slate-900 dark:text-slate-100 mt-1">
                <ArrowLeftRight className="w-3 h-3 text-slate-500" />
                <span>Dual Property Wild</span>
              </div>
            </div>
          )}

          {/* Active color badge */}
          {card.selectedColor && (
            <div className="my-1 p-1 bg-slate-100 dark:bg-slate-950 rounded text-center">
              <div className="text-[7px] text-slate-500 uppercase font-bold">Active As:</div>
              <div
                className={`text-[8px] md:text-[9px] font-black uppercase px-1 py-0.5 rounded inline-block mt-0.5 ${
                  COLOR_CONFIG[card.selectedColor].bgClass
                } ${COLOR_CONFIG[card.selectedColor].textClass}`}
              >
                {COLOR_CONFIG[card.selectedColor].name}
              </div>
            </div>
          )}

          {/* Description */}
          <div className="text-[7px] md:text-[8px] text-slate-600 dark:text-slate-400 text-center leading-tight">
            {card.isAllColorWildcard
              ? 'Can be used as any property color. Reorganize anytime on your turn.'
              : 'Can be played as either color shown above.'}
          </div>

          <div className="flex items-center justify-between text-[7px] md:text-[8px] text-slate-500 font-semibold px-0.5">
            <span>MONOPOLY DEAL</span>
            <span>WILD</span>
          </div>
        </div>
      )}

      {/* MONEY CARD */}
      {card.type === 'money' && (
        <div className="flex-1 flex flex-col justify-between border-2 border-emerald-600/40 dark:border-emerald-500/30 rounded-sm p-1.5 bg-gradient-to-b from-emerald-50 via-emerald-100/40 to-emerald-50 dark:from-emerald-950/60 dark:to-slate-950">
          <div className="text-[7.5px] md:text-[8.5px] font-black tracking-widest text-emerald-900 dark:text-emerald-300 text-center uppercase border-b border-emerald-300 dark:border-emerald-800 pb-0.5">
            MONOPOLY DEAL BANK
          </div>

          <div className="my-auto text-center py-1">
            <div className="text-3xl md:text-4xl font-black font-mono tracking-tighter text-emerald-600 dark:text-emerald-400 drop-shadow-sm">
              ${card.value}M
            </div>
            <div className="text-[7.5px] md:text-[9px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-widest mt-0.5">
              CASH MONEY
            </div>
          </div>

          <div className="flex items-center justify-between text-[7px] md:text-[8px] text-emerald-800 dark:text-emerald-400 font-mono font-bold pt-0.5 border-t border-emerald-300 dark:border-emerald-800">
            <span>BANK NOTE</span>
            <span>${card.value}M</span>
          </div>
        </div>
      )}

      {/* ACTION CARD */}
      {card.type === 'action' && (
        <div className="flex-1 flex flex-col justify-between border border-slate-300 dark:border-slate-700 rounded-sm p-1 bg-slate-50 dark:bg-slate-800/40">
          <div
            className={`w-full py-1 px-1 rounded-t-sm font-black uppercase tracking-wider text-center shadow-xs flex items-center justify-center gap-1 ${actionStyle.headerBg}`}
          >
            {actionStyle.icon}
            <span className="truncate text-[8.5px] md:text-[10px]">{card.name}</span>
          </div>

          <div className="my-auto p-1 bg-white dark:bg-slate-950 rounded border border-slate-200 dark:border-slate-800 text-center">
            <p className="text-[7.5px] md:text-[9px] text-slate-700 dark:text-slate-300 leading-tight">
              {card.description}
            </p>
          </div>

          <div className="flex items-center justify-between text-[7px] md:text-[8px] text-slate-500 font-semibold px-0.5">
            <span>ACTION CARD</span>
            <span className="font-mono">${card.value}M</span>
          </div>
        </div>
      )}

      {/* RENT CARD */}
      {card.type === 'rent' && (
        <div className="flex-1 flex flex-col justify-between border border-slate-300 dark:border-slate-700 rounded-sm p-1 bg-amber-50/30 dark:bg-slate-800/40">
          <div className="w-full py-1 px-1 rounded-t-sm font-black uppercase text-center bg-amber-500 text-slate-950 shadow-xs text-[8.5px] md:text-[10.5px]">
            {card.isWildRent ? '★ WILD RENT ★' : 'RENT CARD'}
          </div>

          {card.rentColors && (
            <div className="flex gap-1 justify-center my-1">
              {card.rentColors.map((rc) => {
                const cfg = COLOR_CONFIG[rc];
                return (
                  <span
                    key={rc}
                    className={`px-1.5 py-0.5 rounded text-[7.5px] md:text-[8.5px] font-bold ${cfg.bgClass} ${cfg.textClass}`}
                  >
                    {cfg.name}
                  </span>
                );
              })}
            </div>
          )}

          <div className="text-[7.5px] md:text-[8.5px] text-center text-slate-700 dark:text-slate-300 leading-tight my-auto px-1">
            {card.isWildRent
              ? 'Charge any 1 player rent for any property color set you own.'
              : 'All players pay you rent for either color you own.'}
          </div>

          <div className="flex items-center justify-between text-[7px] md:text-[8px] text-slate-500 font-semibold px-0.5">
            <span>RENT</span>
            <span className="font-mono">${card.value}M</span>
          </div>
        </div>
      )}

      {/* BUILDING (HOUSE / HOTEL) */}
      {card.type === 'building' && (
        <div className="flex-1 flex flex-col justify-between border border-slate-300 dark:border-slate-700 rounded-sm p-1 bg-slate-50 dark:bg-slate-800/40">
          <div
            className={`w-full py-1 px-1 rounded-t-sm font-black uppercase text-center shadow-xs flex items-center justify-center gap-1 ${
              card.actionType === 'house' ? 'bg-emerald-600 text-white' : 'bg-red-700 text-white'
            }`}
          >
            {card.actionType === 'house' ? (
              <Home className="w-3.5 h-3.5" />
            ) : (
              <Building className="w-3.5 h-3.5" />
            )}
            <span className="text-[9px] md:text-[11px]">{card.name}</span>
          </div>

          <div className="my-auto p-1.5 text-center bg-white dark:bg-slate-950 rounded border border-slate-200 dark:border-slate-800">
            <div className="text-base md:text-lg font-black font-mono text-emerald-600 dark:text-emerald-400">
              {card.actionType === 'house' ? '+$3M RENT' : '+$4M RENT'}
            </div>
            <div className="text-[7.5px] md:text-[8.5px] text-slate-600 dark:text-slate-400 mt-0.5">
              {card.actionType === 'house'
                ? 'Place on a completed property set (except Railroads & Utilities).'
                : 'Place on a completed set that already has a House.'}
            </div>
          </div>

          <div className="flex items-center justify-between text-[7px] md:text-[8px] text-slate-500 font-semibold px-0.5">
            <span>BUILDING</span>
            <span className="font-mono">${card.value}M</span>
          </div>
        </div>
      )}

      {/* Authentic Monopoly Deal Corner Currency Seal (Bottom-Right) */}
      <div className="absolute -bottom-1.5 -right-1.5 z-20">
        <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 border border-white dark:border-slate-900 shadow-sm flex items-center justify-center font-black font-mono text-[8px] md:text-[9px] text-slate-950">
          ${card.value}M
        </div>
      </div>
    </div>
  );
};
