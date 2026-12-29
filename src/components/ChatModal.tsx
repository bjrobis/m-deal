import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage, Player } from '../types/game';
import {
  MessageSquare,
  Send,
  X,
  Sparkles,
  Smile,
  Shield,
  Bot,
} from 'lucide-react';

interface ChatModalProps {
  messages: ChatMessage[];
  currentUserId: string;
  currentUserName: string;
  players: Player[];
  isOpen: boolean;
  onClose: () => void;
  onSendMessage: (text: string) => void;
}

const QUICK_TAUNTS = [
  'Pay up! 💸',
  'Just Say No ready! 🚫',
  'Deal Breaker incoming! 💥',
  'Rent time! 🏠',
  'Happy Birthday! 🎂',
  'Nice play! 🔥',
  'Good game! 🤝',
  'Pass Go! 🎴',
];

export const ChatModal: React.FC<ChatModalProps> = ({
  messages,
  currentUserId,
  currentUserName,
  players,
  isOpen,
  onClose,
  onSendMessage,
}) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom on new message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setInputText('');
  };

  const handleQuickTaunt = (taunt: string) => {
    onSendMessage(taunt);
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full h-[85vh] sm:h-[600px] flex flex-col shadow-2xl overflow-hidden">
        {/* Chat Header */}
        <div className="p-3.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow-xs">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                Table Chat
                <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded-full font-mono">
                  {players.length} online
                </span>
              </h3>
              <p className="text-[10px] text-slate-400">
                Messages are live to everyone at this table
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Taunts / Reactions Ribbon */}
        <div className="bg-slate-950/50 border-b border-slate-800 px-3 py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider shrink-0 flex items-center gap-1 mr-1">
            <Sparkles className="w-3 h-3 text-amber-400" /> Quick:
          </span>
          {QUICK_TAUNTS.map((taunt) => (
            <button
              key={taunt}
              type="button"
              onClick={() => handleQuickTaunt(taunt)}
              className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all active:scale-95 whitespace-nowrap"
            >
              {taunt}
            </button>
          ))}
        </div>

        {/* Messages Stream */}
        <div className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-900/60">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-500 italic p-6">
              <MessageSquare className="w-10 h-10 text-slate-700 mb-2" />
              <span>No messages yet. Send a greeting or taunt to your fellow players!</span>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.senderId === currentUserId;
              const sender = players.find((p) => p.id === msg.senderId);

              if (msg.isSystem) {
                return (
                  <div key={msg.id} className="flex justify-center my-1">
                    <span className="text-[10px] bg-slate-950/80 text-amber-300/90 border border-slate-800 px-3 py-1 rounded-full">
                      {msg.text}
                    </span>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 mb-0.5 px-1">
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      {msg.senderName}
                      {sender?.isHost && (
                        <span className="text-[8px] bg-rose-900/80 text-rose-200 px-1 rounded">
                          HOST
                        </span>
                      )}
                      {sender?.isBot && (
                        <span className="text-[8px] bg-blue-900/80 text-blue-200 px-1 rounded flex items-center gap-0.5">
                          <Bot className="w-2.5 h-2.5" /> BOT
                        </span>
                      )}
                    </span>
                    <span className="text-[9px] text-slate-600 font-mono">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>

                  <div
                    className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed break-words shadow-sm ${
                      isMe
                        ? 'bg-amber-400 text-slate-950 font-medium rounded-tr-xs'
                        : 'bg-slate-800 text-slate-100 border border-slate-700 rounded-tl-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSend}
          className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type a message to the table..."
            maxLength={300}
            className="flex-1 bg-slate-900 border border-slate-700 rounded-2xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all ${
              inputText.trim()
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer shadow-md active:scale-95'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
