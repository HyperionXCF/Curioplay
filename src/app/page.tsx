import Link from 'next/link';
import { Sparkles, Brain, Target, Zap, ArrowRight, BookOpen, MessageCircle, TrendingUp } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)]">
      {/* Header */}
      <header className="bg-[var(--color-bg-elevated)] border-b border-[var(--color-border-subtle)]">
        <div className="max-w-6xl mx-auto px-6 py-5">
          <nav className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="w-7 h-7 text-[var(--color-accent)]" />
              <span className="text-xl font-semibold text-[var(--color-text-primary)] font-[var(--font-serif)]">
                Curioplay
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Link 
                href="/login" 
                className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors font-medium"
              >
                Login
              </Link>
              <Link 
                href="/register" 
                className="btn btn-primary"
              >
                Get Started
              </Link>
            </div>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center bg-[var(--color-accent-subtle)] px-4 py-2 rounded-full mb-8 animate-fade-in">
            <Sparkles className="w-4 h-4 text-[var(--color-accent)] mr-2" />
            <span className="text-sm text-[var(--color-accent)] font-medium">
              Learn through questioning, not just answers
            </span>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold text-[var(--color-text-primary)] mb-6 leading-tight font-[var(--font-serif)] animate-fade-in-up">
            Make Learning{' '}
            <span className="text-[var(--color-accent)]">
              Unforgettable
            </span>
          </h1>
          
          <p className="text-lg text-[var(--color-text-secondary)] mb-10 max-w-xl mx-auto animate-fade-in-up stagger-1">
            Curioplay uses AI-powered Socratic questioning to make you THINK, 
            not just memorize. Ask questions, get answers, then prove your understanding.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up stagger-2">
            <Link 
              href="/register" 
              className="btn btn-primary text-base px-8 py-3"
            >
              Start Learning Free <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
            <Link 
              href="/login" 
              className="btn btn-secondary text-base px-8 py-3"
            >
              I already have an account
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <h2 className="text-3xl font-bold text-center text-[var(--color-text-primary)] mb-12 font-[var(--font-serif)] animate-fade-in">
          Why Curioplay Works
        </h2>
        
        <div className="grid md:grid-cols-3 gap-6">
          {/* Feature 1 */}
          <div className="paper p-8 animate-fade-in-up stagger-1">
            <div className="w-14 h-14 bg-[var(--color-accent-subtle)] rounded-2xl flex items-center justify-center mb-5">
              <Brain className="w-7 h-7 text-[var(--color-accent)]" />
            </div>
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-3 font-[var(--font-serif)]">
              Socratic Method
            </h3>
            <p className="text-[var(--color-text-secondary)]">
              We don&apos;t just give answers. Our AI asks you questions that make you think 
              deeply and truly understand concepts.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="paper p-8 animate-fade-in-up stagger-2">
            <div className="w-14 h-14 bg-[var(--color-accent-subtle)] rounded-2xl flex items-center justify-center mb-5">
              <TrendingUp className="w-7 h-7 text-[var(--color-accent)]" />
            </div>
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-3 font-[var(--font-serif)]">
              Adaptive Learning
            </h3>
            <p className="text-[var(--color-text-secondary)]">
              Difficulty adjusts automatically based on how well you answer. 
              Master a topic? We level up. Struggling? We slow down.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="paper p-8 animate-fade-in-up stagger-3">
            <div className="w-14 h-14 bg-[var(--color-accent-subtle)] rounded-2xl flex items-center justify-center mb-5">
              <Target className="w-7 h-7 text-[var(--color-accent)]" />
            </div>
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-3 font-[var(--font-serif)]">
              Track Progress
            </h3>
            <p className="text-[var(--color-text-secondary)]">
              See your XP, streaks, mastered topics, and areas to improve. 
              Gamification keeps you coming back.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-6xl mx-auto px-6 py-16 bg-[var(--color-bg-secondary)]">
        <h2 className="text-3xl font-bold text-center text-[var(--color-text-primary)] mb-12 font-[var(--font-serif)]">
          How It Works
        </h2>
        
        <div className="max-w-3xl mx-auto">
          <div className="space-y-8">
            {[
              { step: '01', title: 'Ask a Question', desc: 'Type or speak any question about anything you want to learn.', icon: MessageCircle },
              { step: '02', title: 'Get an Answer', desc: 'Receive a clear, age-appropriate explanation from our AI tutor.', icon: BookOpen },
              { step: '03', title: 'Prove You Understand', desc: 'Answer a Socratic follow-up question to show what you learned.', icon: Brain },
              { step: '04', title: 'Level Up', desc: 'Earn XP, maintain streaks, and master topics as you progress.', icon: Zap },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-6 animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                <span className="text-4xl font-bold text-[var(--color-border)] font-[var(--font-serif)]">{item.step}</span>
                <div className="flex-1 bg-[var(--color-bg-elevated)] p-5 rounded-xl border border-[var(--color-border-subtle)]">
                  <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">{item.title}</h3>
                  <p className="text-[var(--color-text-secondary)]">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="paper p-12 text-center" style={{ background: 'linear-gradient(135deg, var(--color-accent-subtle) 0%, var(--color-bg-elevated) 100%)' }}>
          <h2 className="text-3xl font-bold text-[var(--color-text-primary)] mb-4 font-[var(--font-serif)]">
            Ready to Learn Smarter?
          </h2>
          <p className="text-[var(--color-text-secondary)] text-lg mb-8 max-w-xl mx-auto">
            Join thousands of curious learners who are mastering topics through active engagement.
          </p>
          <Link 
            href="/register" 
            className="btn btn-primary text-lg px-10 py-3"
          >
            Get Started Now
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--color-border-subtle)] py-8">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center gap-2 mb-4 md:mb-0">
              <Brain className="w-5 h-5 text-[var(--color-accent)]" />
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Curioplay</span>
            </div>
            <p className="text-sm text-[var(--color-text-tertiary)]">
              © 2026 Curioplay. Learn through questioning.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
