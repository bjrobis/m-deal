import React from 'react';
import { COLOR_CONFIG } from '../types/game';

interface GameRulesModalProps {
  onClose: () => void;
}

export const GameRulesModal: React.FC<GameRulesModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-5 shadow-2xl flex flex-col max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
          <h2 className="text-lg font-black text-white">Monopoly Deal Official Rules</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white px-2 py-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
          <div>
            <h3 className="font-extrabold text-sm text-amber-400 mb-1">🎯 Objective</h3>
            <p>
              Be the first player to collect <strong>3 COMPLETE property sets</strong> of different colors.
            </p>
          </div>

          <div>
            <h3 className="font-extrabold text-sm text-amber-400 mb-1">🃏 The Setup & Automated Dealer</h3>
            <ul className="list-disc list-inside space-y-1">
              <li>Each player is dealt <strong>5 cards</strong> at the start of the game.</li>
              <li>On your turn, the automated dealer automatically draws <strong>2 cards</strong> (or <strong>5 cards</strong> if you start your turn with 0 cards in hand!).</li>
              <li>When the draw deck runs out, the discard pile is automatically reshuffled into a new draw deck.</li>
            </ul>
          </div>

          <div>
            <h3 className="font-extrabold text-sm text-amber-400 mb-1">🎮 Your Turn (Play up to 3 cards)</h3>
            <p className="mb-1">You may play up to 3 cards in any combination of:</p>
            <ul className="list-disc list-inside space-y-1">
              <li><strong>Bank Cards:</strong> Put Money cards or Action cards with monetary value into your bank pile. <em>Note: Property cards and Wildcards CANNOT be banked!</em></li>
              <li><strong>Play Properties:</strong> Lay down property cards or wildcards into your property area.</li>
              <li><strong>Action Cards:</strong> Play action cards to center (Rent, Pass Go, Deal Breaker, Debt Collector, Birthday, Sly Deal, Forced Deal, Houses, Hotels).</li>
              <li><strong>Organizing (FREE):</strong> You can freely move wildcards between your property sets or flip their colors anytime during your turn!</li>
            </ul>
          </div>

          <div>
            <h3 className="font-extrabold text-sm text-amber-400 mb-1">💰 Paying Rent & Debts</h3>
            <ul className="list-disc list-inside space-y-1">
              <li>Rent and debts MUST be paid with cards already on the table (Bank or Property cards). <strong>You cannot pay from cards in your hand!</strong></li>
              <li><strong>No change is given!</strong> If you owe $2M and only have a $5M card, the recipient keeps the whole $5M.</li>
              <li>If you have no cards in your bank or properties on the table, you do not pay anything.</li>
            </ul>
          </div>

          <div>
            <h3 className="font-extrabold text-sm text-amber-400 mb-1">🔥 "Double The Rent" Cards</h3>
            <ul className="list-disc list-inside space-y-1">
              <li>Must be played alongside a Rent card on a property you own (costs 2 plays total: 1 for Rent + 1 for Double The Rent).</li>
              <li>Doubles the total rent owed by opponents, including houses (+$3M) and hotels (+$4M)!</li>
              <li>If you hold 2 "Double The Rent" cards and have 3 plays remaining, you can play both on a single Rent card for <strong>4x Quadruple Rent</strong>!</li>
              <li>You can also bank "Double The Rent" cards into your bank for $1M cash value.</li>
            </ul>
          </div>

          <div>
            <h3 className="font-extrabold text-sm text-amber-400 mb-1">🚫 "Just Say No!" Counter-Duels</h3>
            <p>
              A "Just Say No" card can be played out of turn at any time to cancel an action played against you. The attacker can counter your "Just Say No" with their own "Just Say No", which you can counter again if you hold another one!
            </p>
          </div>

          <div>
            <h3 className="font-extrabold text-sm text-amber-400 mb-1">🏁 7-Card Hand Limit (At End of Turn Only)</h3>
            <p>
              The <strong>7-card limit applies strictly at the END of your turn</strong>, NOT at the beginning! When your turn begins, the dealer draws 2 cards, and you can hold more than 7 cards while freely playing your up to 3 cards. Only when you finish or choose to end your turn, if you still have more than 7 cards, must you discard extras down to 7.
            </p>
          </div>

          <div>
            <h3 className="font-extrabold text-sm text-amber-400 mb-1">📊 Property Sets & Non-Wildcard Requirement</h3>
            <p className="mb-2">
              To count as a complete set, a set must reach the full set size AND <strong>contain at least one standard property card that is NOT a wild card</strong>. A set comprised entirely of wildcards does NOT count as a complete set!
            </p>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {Object.entries(COLOR_CONFIG).map(([colorKey, cfg]) => (
                <div key={colorKey} className="p-2 bg-slate-950/60 rounded-lg border border-slate-800">
                  <div className={`px-1 rounded text-[10px] font-bold uppercase inline-block mb-1 ${cfg.bgClass} ${cfg.textClass}`}>
                    {cfg.name} (Set of {cfg.fullSetSize})
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    Rent: {cfg.rents.map((r, i) => `${i + 1} card: $${r}M`).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl"
          >
            Got It!
          </button>
        </div>
      </div>
    </div>
  );
};
