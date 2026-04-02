'use client';

import { useState } from 'react';
import { 
  MessageSquare, Plus, Minus, ChevronRight, Brain, Loader2, Trash2
} from 'lucide-react';

interface Session {
  id: string;
  topic: string;
  messages: any[];
  lastActivity: Date;
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: Session[];
  currentSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onNewSession: () => void;
}

export default function Sidebar({ isOpen, onClose, sessions, currentSessionId, onSelectSession, onNewSession }: SidebarProps) {
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);

  const formatDate = (date: Date) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/20 z-40 lg:hidden"
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-72 bg-[var(--color-bg-secondary)] border-r border-[var(--color-border-subtle)] z-50 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-[var(--color-border-subtle)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-[var(--color-text-primary)] font-[var(--font-serif)]">
              Conversations
            </h2>
            <button 
              onClick={onClose}
              className="p-1.5 hover:bg-[var(--color-bg-tertiary)] rounded-lg transition-colors lg:hidden"
            >
              <Minus className="w-4 h-4 text-[var(--color-text-secondary)]" />
            </button>
          </div>
          <button
            onClick={onNewSession}
            className="btn btn-primary w-full"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto p-3">
          {sessions.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare className="w-10 h-10 mx-auto mb-3 text-[var(--color-text-tertiary)]" />
              <p className="text-sm text-[var(--color-text-tertiary)]">
                No conversations yet
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {sessions.map((session) => (
                <button
                  key={session.id}
                  onClick={() => onSelectSession(session.id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors text-left ${
                    currentSessionId === session.id
                      ? 'bg-[var(--color-accent-subtle)] border border-[var(--color-accent)]'
                      : 'hover:bg-[var(--color-bg-tertiary)] border border-transparent'
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-[var(--color-accent-subtle)] flex items-center justify-center flex-shrink-0">
                    <Brain className="w-4 h-4 text-[var(--color-accent)]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">
                      {session.topic}
                    </p>
                    <p className="text-xs text-[var(--color-text-tertiary)]">
                      {formatDate(session.lastActivity)}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--color-text-tertiary)] flex-shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
