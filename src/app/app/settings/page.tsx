'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Brain, Settings as SettingsIcon, Plus, Trash2, 
  Loader2, ArrowLeft, Flame, Star, Target
} from 'lucide-react';

interface Interest {
  id: number;
  topic: string;
  score: number;
  average_comprehension: number;
}

export default function SettingsPage() {
  const router = useRouter();
  const [interests, setInterests] = useState<Interest[]>([]);
  const [loading, setLoading] = useState(true);
  const [newInterest, setNewInterest] = useState('');
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      router.push('/login');
      return;
    }
    
    setUser(JSON.parse(userData));
    fetchInterests();
  }, [router]);

  const fetchInterests = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch('/api/interests', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setInterests(data.interests || []);
    } catch (error) {
      console.error('Failed to fetch interests:', error);
    } finally {
      setLoading(false);
    }
  };

  const addInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInterest.trim()) return;

    setSaving(true);
    try {
      const token = localStorage.getItem('accessToken');
      await fetch('/api/interests', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ topic: newInterest.trim() })
      });
      setNewInterest('');
      fetchInterests();
    } catch (error) {
      console.error('Failed to add interest:', error);
    } finally {
      setSaving(false);
    }
  };

  const removeInterest = async (topic: string) => {
    try {
      const token = localStorage.getItem('accessToken');
      await fetch(`/api/interests?topic=${encodeURIComponent(topic)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchInterests();
    } catch (error) {
      console.error('Failed to remove interest:', error);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[var(--color-bg-primary)] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--color-text-tertiary)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)]">
      {/* Header */}
      <header className="bg-[var(--color-bg-elevated)] border-b border-[var(--color-border-subtle)] sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-5 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link 
                href="/app"
                className="p-2 hover:bg-[var(--color-bg-secondary)] rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-[var(--color-text-secondary)]" />
              </Link>
              <div className="flex items-center gap-2">
                <SettingsIcon className="w-5 h-5 text-[var(--color-accent)]" />
                <h1 className="text-xl font-semibold text-[var(--color-text-primary)] font-[var(--font-serif)]">
                  Settings
                </h1>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 py-8 space-y-8">
        {/* User Stats */}
        <section className="paper p-6 animate-fade-in-up">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 font-[var(--font-serif)]">
            Your Progress
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-[var(--color-bg-secondary)] rounded-xl p-4 text-center">
              <Flame className="w-6 h-6 mx-auto mb-2 text-[var(--color-accent)]" />
              <p className="text-2xl font-bold text-[var(--color-text-primary)]">{user.streak}</p>
              <p className="text-xs text-[var(--color-text-tertiary)]">Day Streak</p>
            </div>
            <div className="bg-[var(--color-bg-secondary)] rounded-xl p-4 text-center">
              <Star className="w-6 h-6 mx-auto mb-2 text-yellow-500" />
              <p className="text-2xl font-bold text-[var(--color-text-primary)]">{user.xp}</p>
              <p className="text-xs text-[var(--color-text-tertiary)]">Total XP</p>
            </div>
            <div className="bg-[var(--color-bg-secondary)] rounded-xl p-4 text-center">
              <Target className="w-6 h-6 mx-auto mb-2 text-[var(--color-accent)]" />
              <p className="text-2xl font-bold text-[var(--color-text-primary)]">
                {user.xp < 100 ? 'Beginner' : user.xp < 500 ? 'Explorer' : user.xp < 1000 ? 'Learner' : 'Master'}
              </p>
              <p className="text-xs text-[var(--color-text-tertiary)]">Level</p>
            </div>
          </div>
        </section>

        {/* Interests Management */}
        <section className="paper p-6 animate-fade-in-up stagger-1">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2 font-[var(--font-serif)]">
            Your Interests
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)] mb-6">
            Add topics you&apos;re interested in to personalize your learning experience.
          </p>

          {/* Add New Interest */}
          <form onSubmit={addInterest} className="flex gap-3 mb-6">
            <input
              type="text"
              value={newInterest}
              onChange={(e) => setNewInterest(e.target.value)}
              placeholder="Enter a topic (e.g., Astronomy, History)"
              className="input flex-1"
              disabled={saving}
            />
            <button
              type="submit"
              disabled={saving || !newInterest.trim()}
              className="btn btn-primary px-5"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Add
                </>
              )}
            </button>
          </form>

          {/* Interests List */}
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--color-text-tertiary)]" />
            </div>
          ) : interests.length === 0 ? (
            <div className="text-center py-8 bg-[var(--color-bg-secondary)] rounded-xl">
              <Brain className="w-10 h-10 mx-auto mb-3 text-[var(--color-text-tertiary)]" />
              <p className="text-sm text-[var(--color-text-secondary)]">
                No interests added yet
              </p>
              <p className="text-xs text-[var(--color-text-tertiary)] mt-1">
                Add topics you want to learn about
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {interests.map((interest, index) => (
                <div 
                  key={interest.id}
                  className="flex items-center justify-between p-4 bg-[var(--color-bg-secondary)] rounded-xl animate-fade-in-up"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--color-accent-subtle)] flex items-center justify-center">
                      <Brain className="w-5 h-5 text-[var(--color-accent)]" />
                    </div>
                    <div>
                      <p className="font-medium text-[var(--color-text-primary)]">
                        {interest.topic}
                      </p>
                      <p className="text-xs text-[var(--color-text-tertiary)]">
                        Score: {interest.score} • Comprehension: {interest.average_comprehension?.toFixed(1)}/10
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => removeInterest(interest.topic)}
                    className="p-2 hover:bg-[var(--color-bg-tertiary)] rounded-lg transition-colors text-[var(--color-text-tertiary)] hover:text-[var(--color-error)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Account Info */}
        <section className="paper p-6 animate-fade-in-up stagger-2">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 font-[var(--font-serif)]">
            Account
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between py-2 border-b border-[var(--color-border-subtle)]">
              <span className="text-[var(--color-text-secondary)]">Name</span>
              <span className="text-[var(--color-text-primary)] font-medium">{user.name}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[var(--color-border-subtle)]">
              <span className="text-[var(--color-text-secondary)]">Email</span>
              <span className="text-[var(--color-text-primary)]">{user.email}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[var(--color-text-secondary)]">Age</span>
              <span className="text-[var(--color-text-primary)]">{user.age} years</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
