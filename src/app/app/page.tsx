'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { 
  Brain, LogOut, Mic, MicOff, Loader2, Send,
  Flame, Star, MessageCircle, Plus, X, ChevronRight
} from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  topic?: string;
  followUpQuestions?: string[];
  hint?: string;
  isAwaitingAnswer?: boolean;
  currentQuestion?: string;
  relatedTopics?: string[];
  foundationalTopics?: string[];
  isGeneralConversation?: boolean;
}

interface Session {
  id: string;
  topic: string;
  messages: Message[];
  lastActivity: Date;
}

export default function AppPage() {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [user, setUser] = useState<any>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [answerValue, setAnswerValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentTopic, setCurrentTopic] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<string | null>(null);
  const [followUpQuestions, setFollowUpQuestions] = useState<string[]>([]);
  const [collectedAnswers, setCollectedAnswers] = useState<Record<string, string>>({});
  const [selectedQuestion, setSelectedQuestion] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [interests, setInterests] = useState<any[]>([]);
  const [newInterest, setNewInterest] = useState('');
  const [savingInterest, setSavingInterest] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [currentFact, setCurrentFact] = useState('');
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      router.push('/login');
      return;
    }
    
    setUser(JSON.parse(userData));
    loadSessions();
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const randomFacts = [
    "Honey never spoils! Archaeologists found 3000-year-old honey in Egyptian tombs that was still edible.",
    "A day on Venus is longer than a year on Venus.",
    "Octopuses have three hearts and blue blood.",
    "The shortest war in history lasted 38-45 minutes between Britain and Zanzibar in 1896.",
    "Bananas are berries, but strawberries aren't.",
    "A cloud can weigh more than a million pounds.",
    "The unicorn is the national animal of Scotland.",
    "Hot water freezes faster than cold water - this is called the Mpemba effect.",
    "There are more stars in the universe than grains of sand on all Earth's beaches.",
    "The heart of a blue whale is so big that a small child could crawl through its arteries.",
    "Some metals can explode when they come into contact with water.",
    "The oldest known living tree is over 5,000 years old.",
    "Lightning strikes Earth about 8 million times per day.",
    "A jiffy is an actual unit of time: 1/100th of a second.",
    "The inventor of the Pringles can is buried in one.",
    "Dolphins sleep with one eye open.",
    "The world's oldest known joke is from 1900 BC - it was a Sumerian proverb.",
    "Oxford University is older than the Aztec Empire.",
  ];

  useEffect(() => {
    if (evaluating) {
      setCurrentFact(randomFacts[Math.floor(Math.random() * randomFacts.length)]);
      const interval = setInterval(() => {
        setCurrentFact(randomFacts[Math.floor(Math.random() * randomFacts.length)]);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [evaluating]);

  // Load collected answers from localStorage on mount
  useEffect(() => {
    const savedAnswers = localStorage.getItem('collectedAnswers');
    if (savedAnswers) {
      try {
        const parsed = JSON.parse(savedAnswers);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          setCollectedAnswers(parsed);
        }
      } catch (e) {
        localStorage.removeItem('collectedAnswers');
      }
    }
  }, []);

  // Save collected answers to localStorage whenever they change
  useEffect(() => {
    if (Object.keys(collectedAnswers).length > 0) {
      localStorage.setItem('collectedAnswers', JSON.stringify(collectedAnswers));
    } else {
      localStorage.removeItem('collectedAnswers');
    }
  }, [collectedAnswers]);

  const loadSessions = () => {
    const saved = localStorage.getItem('chatSessions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) {
          throw new Error('Invalid session data');
        }
        setSessions(parsed);
        if (parsed.length > 0) {
          setCurrentSessionId(parsed[0].id);
          setMessages(parsed[0].messages || []);
          if (parsed[0].messages?.length > 0) {
            const lastMsg = parsed[0].messages[parsed[0].messages.length - 1];
            if (lastMsg.isAwaitingAnswer) {
              setCurrentQuestion(lastMsg.currentQuestion || null);
              setFollowUpQuestions(lastMsg.followUpQuestions || []);
            }
          }
        }
      } catch (e) {
        console.error('Failed to load sessions:', e);
        localStorage.removeItem('chatSessions');
        // Reset to empty state
        setSessions([]);
        setMessages([]);
        setCurrentSessionId(null);
      }
    }
  };

  const saveSessions = (newSessions: Session[]) => {
    setSessions(newSessions);
    localStorage.setItem('chatSessions', JSON.stringify(newSessions));
  };

  const updateSessionMessages = (newMessages: Message[]) => {
    if (!currentSessionId) return;
    const updated = sessions.map(s => 
      s.id === currentSessionId 
        ? { ...s, messages: newMessages, lastActivity: new Date() }
        : s
    );
    saveSessions(updated);
  };

  const createNewSession = () => {
    const newSession: Session = {
      id: Date.now().toString(),
      topic: 'New Chat',
      messages: [],
      lastActivity: new Date()
    };
    const updated = [newSession, ...sessions];
    saveSessions(updated);
    setCurrentSessionId(newSession.id);
    setMessages([]);
    setCurrentTopic(null);
    setCurrentQuestion(null);
    setFollowUpQuestions([]);
  };

  const selectSession = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      setCurrentSessionId(sessionId);
      setMessages(session.messages || []);
      const lastMsg = session.messages?.[session.messages.length - 1];
      if (lastMsg?.isAwaitingAnswer) {
        setCurrentQuestion(lastMsg.currentQuestion || null);
        setFollowUpQuestions(lastMsg.followUpQuestions || []);
      } else {
        setCurrentQuestion(null);
        setFollowUpQuestions([]);
      }
    }
    setShowSidebar(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    router.push('/');
  };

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
    }
  };

  const addInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInterest.trim()) return;
    setSavingInterest(true);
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
      setSavingInterest(false);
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

  const startListening = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputValue(transcript);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        
        // Handle specific error types
        if (event.error === 'not-allowed' || event.error === 'permission-denied') {
          alert('Microphone access denied. Please allow microphone access in your browser settings to use voice input.');
        } else if (event.error === 'no-speech') {
          // No speech detected - just silently stop
        } else if (event.error !== 'aborted') {
          // Show error for other issues
          alert('Voice recognition error. Please try again or type your message.');
        }
      };
      
      recognition.onend = () => setIsListening(false);
      
      try {
        recognition.start();
        setIsListening(true);
      } catch (err) {
        console.error('Failed to start recognition:', err);
        setIsListening(false);
        alert('Could not start voice recognition. Please check your microphone settings.');
      }
    } else {
      alert('Voice recognition is not supported in this browser. Please use Chrome or Edge.');
    }
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
    };
    
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    updateSessionMessages(updatedMessages);
    
    setInputValue('');
    setLoading(true);

    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userInput: text }),
      });

      if (!res.ok) throw new Error('Failed to get response');

      const data = await res.json();
      
      setCurrentTopic(data.topic);
      setFollowUpQuestions(data.followUpQuestions || []);
      setSelectedQuestion(data.followUpQuestions?.[0] || null);

      // Check if this is a general conversation (not educational)
      const isGeneral = data.isGeneralConversation === true;
      const shouldAskQuestions = !isGeneral && (data.followUpQuestions?.length || 0) > 0;

      // Update session topic
      const sessionIndex = sessions.findIndex(s => s.id === currentSessionId);
      if (sessionIndex >= 0) {
        sessions[sessionIndex].topic = data.topic;
        sessions[sessionIndex].lastActivity = new Date();
        saveSessions([...sessions]);
      }

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.aiAnswer,
        topic: data.topic,
        followUpQuestions: shouldAskQuestions ? data.followUpQuestions : [],
        hint: data.hint,
        isAwaitingAnswer: shouldAskQuestions,
        currentQuestion: shouldAskQuestions ? (data.followUpQuestions?.[0] || null) : null,
        relatedTopics: data.relatedTopics || [],
        foundationalTopics: data.foundationalTopics || [],
        isGeneralConversation: isGeneral,
      };
      
      const finalMessages = [...updatedMessages, aiMessage];
      setMessages(finalMessages);
      updateSessionMessages(finalMessages);
      setCurrentQuestion(shouldAskQuestions ? (data.followUpQuestions?.[0] || null) : null);
    } catch (err: any) {
      console.error(err);
      
      // Remove the user's message that was added since it failed
      setMessages(prev => prev.slice(0, -1));
      updateSessionMessages(messages.slice(0, -1));
      
      // Handle specific error types
      let errorMessage = 'Something went wrong. Please try again.';
      
      if (err.message?.includes('401') || err.message?.includes('Unauthorized') || err.message?.includes('token')) {
        errorMessage = 'Session expired. Please refresh the page and log in again.';
        // Auto-redirect to login after showing error
        setTimeout(() => {
          handleLogout();
        }, 2000);
      } else if (err.message?.includes('429') || err.message?.includes('rate')) {
        errorMessage = 'Too many requests. Please wait a moment and try again.';
      } else if (err.message?.includes('400')) {
        errorMessage = err.message || 'Please enter a valid question.';
      }
      
      // Show error message to user
      const errorMsg: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: `⚠️ ${errorMessage}`,
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = () => {
    if (!answerValue.trim() || !currentQuestion) return;
    
    const answerText = answerValue;
    const questionKey = selectedQuestion || currentQuestion;
    
    // Store the answer locally
    const newCollectedAnswers = {
      ...collectedAnswers,
      [questionKey]: answerText
    };
    setCollectedAnswers(newCollectedAnswers);

    // Move to next question
    const remainingQuestions = followUpQuestions.filter(q => q !== selectedQuestion);
    setFollowUpQuestions(remainingQuestions);
    setSelectedQuestion(remainingQuestions[0] || null);
    setCurrentQuestion(remainingQuestions[0] || null);
    setAnswerValue('');

    // If no more questions, auto-submit
    if (remainingQuestions.length === 0) {
      setTimeout(() => {
        triggerSubmitAll(newCollectedAnswers);
      }, 100);
    }
  };

  const triggerSubmitAll = async (answers: Record<string, string>) => {
    setEvaluating(true);
    setLoading(true);

    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch('/api/chat/evaluate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          answers,
          topic: currentTopic,
        }),
      });

      if (!res.ok) throw new Error('Failed to evaluate answers');

      const data = await res.json();
      
      // Build feedback message
      let feedbackContent = "🎯 **Here's how you did:**\n\n";
      
      if (data.evaluations && Array.isArray(data.evaluations)) {
        data.evaluations.forEach((item: any, index: number) => {
          feedbackContent += `**Q${index + 1}:** ${item.question}\n`;
          feedbackContent += `📝 Your answer: ${item.answer}\n`;
          feedbackContent += `⭐ Score: ${item.score}/10\n`;
          feedbackContent += `💬 ${item.feedback}\n\n`;
        });
      }

      if (data.xpEarned) {
        feedbackContent += `✨ **Total XP Earned: ${data.xpEarned}**`;
      }

      const feedbackMsg: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: feedbackContent,
      };

      const finalMessages = [...messages, feedbackMsg];
      setMessages(finalMessages);
      updateSessionMessages(finalMessages);

      // Clear collected answers (both state and localStorage)
      setCollectedAnswers({});
      localStorage.removeItem('collectedAnswers');
      setFollowUpQuestions([]);
      setCurrentQuestion(null);
      setSelectedQuestion(null);

      // Update user stats
      if (data.stats) {
        const currentUser = localStorage.getItem('user');
        if (currentUser) {
          const userData = JSON.parse(currentUser);
          userData.xp = (userData.xp || 0) + (data.xpEarned || 0);
          if (data.stats.streak !== undefined) {
            userData.streak = data.stats.streak;
          }
          localStorage.setItem('user', JSON.stringify(userData));
          setUser(userData);
        }
      }

      // Set suggested questions for next exploration
      if (data.suggestedQuestions && data.suggestedQuestions.length > 0) {
        setSuggestedQuestions(data.suggestedQuestions.slice(0, 3));
      }
    } catch (err) {
      console.error('Trigger submit error:', err);
      // Show a fallback message
      const fallbackMsg: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: "Thanks for your answers! Keep exploring and learning. Try asking another question to continue your journey! 🚀",
      };
      setMessages(prev => [...prev, fallbackMsg]);
      setSuggestedQuestions([
        "Tell me more about this topic",
        "Can you give me another example?",
        "What should I learn next?"
      ]);
    } finally {
      setLoading(false);
      setEvaluating(false);
    }
  };

  const submitAllAnswers = async () => {
    if (Object.keys(collectedAnswers).length === 0) return;
    
    setEvaluating(true);
    setLoading(true);

    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        alert('Session expired. Please refresh and log in again.');
        setEvaluating(false);
        setLoading(false);
        return;
      }
      
      const res = await fetch('/api/chat/evaluate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          answers: collectedAnswers,
          topic: currentTopic,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 401) {
          alert('Session expired. Please refresh the page and log in again.');
          setEvaluating(false);
          setLoading(false);
          return;
        }
        if (res.status === 429 || errData.retry) {
          alert('API rate limit reached. Please wait a moment and try again, or refresh the page.');
          setEvaluating(false);
          setLoading(false);
          return;
        }
        // For other errors, show the error but continue
        console.error('Evaluate API error:', errData);
        alert('Something went wrong: ' + (errData.error || 'Unknown error'));
        setEvaluating(false);
        setLoading(false);
        return;
      }

      const data = await res.json();
      
      // Build feedback message with better formatting
      let feedbackContent = "🎯 **Here's how you did:**\n\n";
      
      if (data.evaluations && Array.isArray(data.evaluations)) {
        data.evaluations.forEach((item: any, index: number) => {
          const score = typeof item.score === 'number' ? item.score : 0;
          const scoreEmoji = score >= 8 ? '🌟' : score >= 6 ? '👍' : score >= 4 ? '💪' : '📚';
          
          feedbackContent += `**Question ${index + 1}:** ${item.question || 'Question ' + (index + 1)}\n`;
          feedbackContent += `📝 **Your answer:** ${item.answer || 'No answer provided'}\n`;
          feedbackContent += `**${scoreEmoji} Score:** ${score}/10\n`;
          feedbackContent += `💬 **Feedback:** ${item.feedback || 'Good effort!'}\n\n`;
          feedbackContent += `---\n\n`;
        });
      }

      if (data.xpEarned) {
        feedbackContent += `✨ **Total XP Earned: +${data.xpEarned}**\n`;
        feedbackContent += `\nKeep learning! Every question helps you grow. 🚀`;
      }

      const feedbackMsg: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: feedbackContent,
      };

      const finalMessages = [...messages, feedbackMsg];
      setMessages(finalMessages);
      updateSessionMessages(finalMessages);

      // Clear collected answers (both state and localStorage)
      setCollectedAnswers({});
      localStorage.removeItem('collectedAnswers');
      setFollowUpQuestions([]);
      setCurrentQuestion(null);
      setSelectedQuestion(null);

      // Update user stats
      if (data.stats) {
        const currentUser = localStorage.getItem('user');
        if (currentUser) {
          const userData = JSON.parse(currentUser);
          userData.xp = (userData.xp || 0) + (data.xpEarned || 0);
          if (data.stats.streak !== undefined) {
            userData.streak = data.stats.streak;
          }
          localStorage.setItem('user', JSON.stringify(userData));
          setUser(userData);
        }
      }

      // Set suggested questions for next exploration
      if (data.suggestedQuestions && data.suggestedQuestions.length > 0) {
        setSuggestedQuestions(data.suggestedQuestions.slice(0, 3));
      }
    } catch (err) {
      console.error('Submit answers error:', err);
      // Show a fallback message to the user
      const fallbackMsg: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: "Thanks for your answers! Keep exploring and learning. Try asking another question to continue your journey! 🚀",
      };
      setMessages(prev => [...prev, fallbackMsg]);
      setSuggestedQuestions([
        "Tell me more about this topic",
        "Can you give me another example?",
        "What should I learn next?"
      ]);
    } finally {
      setLoading(false);
      setEvaluating(false);
    }
  };

  const selectFollowUpQuestion = (question: string) => {
    setSelectedQuestion(question);
    setCurrentQuestion(question);
  };

  const skipQuestion = () => {
    const remaining = followUpQuestions.filter(q => q !== selectedQuestion);
    setFollowUpQuestions(remaining);
    if (remaining.length > 0) {
      setSelectedQuestion(remaining[0]);
      setCurrentQuestion(remaining[0]);
    } else {
      setCurrentQuestion(null);
      setSelectedQuestion(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  const handleAnswerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitAnswer();
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[var(--color-bg-primary)] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--color-text-tertiary)]" />
      </div>
    );
  }

  const isNewChat = messages.length === 0;

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)] flex">
      {/* Sidebar */}
      <Sidebar 
        isOpen={showSidebar} 
        onClose={() => setShowSidebar(false)}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={selectSession}
        onNewSession={createNewSession}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-screen">
        {/* Header */}
        <header className="h-14 bg-[var(--color-bg-elevated)] border-b border-[var(--color-border-subtle)] flex items-center justify-between px-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowSidebar(true)}
              className="p-2 hover:bg-[var(--color-bg-secondary)] rounded-lg transition-colors lg:hidden"
            >
              <MessageCircle className="w-5 h-5 text-[var(--color-text-secondary)]" />
            </button>
            <Link href="/app" className="flex items-center gap-2">
              <Brain className="w-6 h-6 text-[var(--color-accent)]" />
              <span className="font-semibold text-[var(--color-text-primary)] font-[var(--font-serif)]">
                Curioplay
              </span>
            </Link>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-3 text-sm text-[var(--color-text-secondary)] mr-2">
              <span className="flex items-center gap-1">
                <Flame className="w-4 h-4 text-[var(--color-accent)]" /> {user.streak}
              </span>
              <span className="flex items-center gap-1">
                <Star className="w-4 h-4 text-yellow-500" /> {user.xp}
              </span>
            </div>
            <button onClick={() => { fetchInterests(); setShowSettings(true); }} className="p-2 hover:bg-[var(--color-bg-secondary)] rounded-lg transition-colors">
              <span className="text-sm text-[var(--color-text-secondary)]">Settings</span>
            </button>
            <button onClick={handleLogout} className="p-2 hover:bg-[var(--color-bg-secondary)] rounded-lg transition-colors">
              <span className="text-sm text-[var(--color-text-secondary)]">Logout</span>
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-3xl mx-auto space-y-6">
            {isNewChat ? (
              /* Initial Greeting State */
              <div className="text-center py-16">
                <div className="w-24 h-24 mx-auto mb-6 rounded-3xl bg-[var(--color-accent-subtle)] flex items-center justify-center">
                  <Brain className="w-12 h-12 text-[var(--color-accent)]" />
                </div>
                <h1 className="text-3xl font-semibold text-[var(--color-text-primary)] mb-3 font-[var(--font-serif)]">
                  Hello {user.name}! 👋
                </h1>
                <p className="text-[var(--color-text-secondary)] max-w-lg mx-auto mb-8">
                  I&apos;m your Socratic learning companion. Ask me anything and I&apos;ll help you understand through questions that make you think!
                </p>
                
                {/* Quick Query Buttons */}
                <div className="flex flex-wrap justify-center gap-2 mb-8">
                  {['Explain Quantum Physics', 'How does AI work?', 'Tell me about Space', 'What is Philosophy?', 'How do computers work?', 'What is history?'].map((q) => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      disabled={loading}
                      className="px-4 py-2 bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] rounded-full text-sm text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                {/* Input */}
                <div className="max-w-xl mx-auto">
                  <div className="relative flex items-end">
                    <textarea
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Or ask your own question..."
                      className="input w-full py-3 pr-24 text-base"
                      rows={2}
                      style={{ resize: 'none' }}
                    />
                    <div className="absolute right-2 bottom-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={startListening}
                        className={`p-2 rounded-lg transition-colors ${
                          isListening ? 'bg-red-500/20 text-red-500' : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]'
                        }`}
                      >
                        {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => sendMessage(inputValue)}
                        disabled={loading || !inputValue.trim()}
                        className="btn btn-primary px-3 py-2"
                      >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Chat Messages */
              <>
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] ${msg.role === 'user' ? 'order-2' : 'order-1'}`}>
                      {msg.role === 'assistant' && (
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-6 h-6 rounded-md bg-[var(--color-accent)] flex items-center justify-center">
                            <Brain className="w-4 h-4 text-white" />
                          </div>
                          <span className="text-xs text-[var(--color-text-tertiary)]">Curioplay</span>
                        </div>
                      )}
                      
                      <div className={`rounded-2xl p-4 ${
                        msg.role === 'user' 
                          ? 'bg-[var(--color-accent)] text-white' 
                          : 'bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)]'
                      }`}>
                        {msg.role === 'assistant' ? (
                          <div className="text-[15px] leading-relaxed">
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          </div>
                        ) : (
                          <div className="whitespace-pre-wrap text-[15px] leading-relaxed">{msg.content}</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {/* AI Loading Indicator */}
                {loading && (
                  <div className="flex justify-start animate-fade-in">
                    <div className="max-w-[85%]">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-md bg-[var(--color-accent)] flex items-center justify-center">
                          <Brain className="w-4 h-4 text-white" />
                        </div>
                        <span className="text-xs text-[var(--color-text-tertiary)]">Curioplay</span>
                      </div>
                      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] rounded-2xl p-4">
                        <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span className="text-sm">Thinking...</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Follow-up Questions Answer Box */}
                {(currentQuestion || Object.keys(collectedAnswers).length > 0) && (
                  <div className="animate-fade-in-up">
                    <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-accent)] rounded-2xl p-5">
                      <div className="flex items-center gap-2 mb-3">
                        <Brain className="w-5 h-5 text-[var(--color-accent)]" />
                        <span className="text-sm font-medium text-[var(--color-accent)]">Your Turn! 🤔</span>
                      </div>
                       
                      <p className="text-[var(--color-text-primary)] font-medium mb-4">
                        {selectedQuestion || currentQuestion}
                      </p>

                      {followUpQuestions.length > 1 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {followUpQuestions.map((q, i) => (
                            <button
                              key={i}
                              onClick={() => selectFollowUpQuestion(q)}
                              className={`px-3 py-1.5 rounded-full text-xs transition-colors ${
                                selectedQuestion === q
                                  ? 'bg-[var(--color-accent)] text-white'
                                  : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]'
                              }`}
                            >
                              Q{i + 1}
                            </button>
                          ))}
                        </div>
                      )}
                      
                      <textarea
                        value={answerValue}
                        onChange={(e) => setAnswerValue(e.target.value)}
                        onKeyDown={handleAnswerKeyDown}
                        placeholder="Type your answer here..."
                        className="input textarea w-full mb-3"
                        rows={3}
                      />
                      
                      <div className="flex gap-2">
                        <button
                          onClick={submitAnswer}
                          disabled={!answerValue.trim() || evaluating}
                          className="btn btn-secondary flex-1"
                        >
                          Save Answer
                        </button>
                        {Object.keys(collectedAnswers).length > 0 && (
                          <button
                            onClick={submitAllAnswers}
                            disabled={evaluating}
                            className="btn btn-primary flex-1"
                          >
                            {evaluating ? <Loader2 className="w-4 h-4 animate-spin" /> : `Submit All (${Object.keys(collectedAnswers).length})`}
                          </button>
                        )}
                      </div>
                      
                      {Object.keys(collectedAnswers).length > 0 && (
                        <div className="mt-3 p-3 bg-[var(--color-bg-secondary)] rounded-xl">
                          <p className="text-xs text-[var(--color-text-tertiary)] mb-2">Saved answers:</p>
                          <div className="space-y-1">
                            {Object.entries(collectedAnswers).map(([q, a]) => (
                              <p key={q} className="text-xs text-[var(--color-text-secondary)] truncate">
                                ✓ {String(q).slice(0, 40)}...
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {evaluating && (
                  <div className="flex justify-start">
                    <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] rounded-2xl px-6 py-5 text-center max-w-md">
                      <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-[var(--color-accent)]" />
                      <p className="text-sm font-medium text-[var(--color-text-primary)] mb-2">
                        Evaluating your answers...
                      </p>
                      <p className="text-xs text-[var(--color-text-tertiary)] italic">
                        💡 {currentFact}
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}

            <div ref={messagesEndRef} />

            {/* Suggested Questions - Show after evaluation */}
            {suggestedQuestions.length > 0 && !currentQuestion && !evaluating && (
              <div className="mt-6 animate-fade-in-up">
                <p className="text-sm text-[var(--color-text-secondary)] mb-3 text-center">
                  Continue exploring:
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {suggestedQuestions.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => sendMessage(q)}
                      disabled={loading}
                      className="px-4 py-2 bg-[var(--color-bg-elevated)] border border-[var(--color-accent)] rounded-full text-sm text-[var(--color-accent)] hover:bg-[var(--color-accent-subtle)] transition-colors disabled:opacity-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setSuggestedQuestions([])}
                  className="block mx-auto mt-3 text-xs text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
                >
                  Dismiss suggestions
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Input Area - Only show when not in initial state */}
        {!isNewChat && !currentQuestion && (
          <div className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] px-4 py-4">
            <div className="max-w-3xl mx-auto">
              <form
                onSubmit={(e) => { e.preventDefault(); sendMessage(inputValue); }}
                className="flex items-end gap-3"
              >
                <button
                  type="button"
                  onClick={startListening}
                  className={`p-3 rounded-xl transition-colors flex-shrink-0 ${
                    isListening 
                      ? 'bg-red-100 text-red-600' 
                      : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)] border border-[var(--color-border-subtle)]'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                
                <div className="flex-1 relative">
                  <textarea
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask another question..."
                    className="input w-full py-2.5 pr-10 resize-none text-sm"
                    rows={1}
                    style={{ minHeight: '42px', maxHeight: '100px' }}
                  />
                </div>
                
                <button
                  type="submit"
                  disabled={loading || !inputValue.trim()}
                  className="btn btn-primary px-3 py-2 flex-shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        user={user}
        interests={interests}
        newInterest={newInterest}
        setNewInterest={setNewInterest}
        onAddInterest={addInterest}
        onRemoveInterest={removeInterest}
        saving={savingInterest}
      />
    </div>
  );
}

/* Sidebar Component */
function Sidebar({ isOpen, onClose, sessions, currentSessionId, onSelectSession, onNewSession }: {
  isOpen: boolean;
  onClose: () => void;
  sessions: Session[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
}) {
  const formatDate = (date: Date) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return d.toLocaleDateString();
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40 lg:hidden" onClick={onClose} />
      <aside className="fixed left-0 top-0 h-full w-72 bg-[var(--color-bg-secondary)] border-r border-[var(--color-border-subtle)] z-50 flex flex-col">
        <div className="p-4 border-b border-[var(--color-border-subtle)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-[var(--color-text-primary)] font-[var(--font-serif)]">Chats</h2>
            <button onClick={onClose} className="p-1.5 hover:bg-[var(--color-bg-tertiary)] rounded-lg lg:hidden">
              <X className="w-4 h-4 text-[var(--color-text-secondary)]" />
            </button>
          </div>
          <button onClick={onNewSession} className="btn btn-primary w-full">
            <Plus className="w-4 h-4" /> New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          {sessions.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-text-tertiary)] py-8">No chats yet</p>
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
                    <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">{session.topic}</p>
                    <p className="text-xs text-[var(--color-text-tertiary)]">{formatDate(session.lastActivity)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function SettingsModal({ isOpen, onClose, user, interests, newInterest, setNewInterest, onAddInterest, onRemoveInterest, saving }: {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  interests: any[];
  newInterest: string;
  setNewInterest: (v: string) => void;
  onAddInterest: (e: React.FormEvent) => void;
  onRemoveInterest: (topic: string) => void;
  saving: boolean;
}) {
  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-50" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
        <div className="bg-[var(--color-bg-elevated)] rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] overflow-hidden pointer-events-auto animate-scale-in">
          <div className="p-5 border-b border-[var(--color-border-subtle)] flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)] font-[var(--font-serif)]">
              Settings
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-[var(--color-bg-secondary)] rounded-lg transition-colors">
              <X className="w-5 h-5 text-[var(--color-text-secondary)]" />
            </button>
          </div>
          
          <div className="p-5 overflow-y-auto max-h-[calc(80vh-120px)] space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-[var(--color-bg-secondary)] rounded-xl p-3 text-center">
                <Flame className="w-5 h-5 mx-auto mb-1 text-[var(--color-accent)]" />
                <p className="text-xl font-bold text-[var(--color-text-primary)]">{user.streak}</p>
                <p className="text-xs text-[var(--color-text-tertiary)]">Streak</p>
              </div>
              <div className="bg-[var(--color-bg-secondary)] rounded-xl p-3 text-center">
                <Star className="w-5 h-5 mx-auto mb-1 text-yellow-500" />
                <p className="text-xl font-bold text-[var(--color-text-primary)]">{user.xp}</p>
                <p className="text-xs text-[var(--color-text-tertiary)]">XP</p>
              </div>
              <div className="bg-[var(--color-bg-secondary)] rounded-xl p-3 text-center">
                <Brain className="w-5 h-5 mx-auto mb-1 text-[var(--color-accent)]" />
                <p className="text-xl font-bold text-[var(--color-text-primary)]">
                  {user.xp < 100 ? 'Beginner' : user.xp < 500 ? 'Explorer' : user.xp < 1000 ? 'Learner' : 'Master'}
                </p>
                <p className="text-xs text-[var(--color-text-tertiary)]">Level</p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-[var(--color-text-primary)] mb-2">Your Interests</h3>
              <p className="text-xs text-[var(--color-text-secondary)] mb-3">
                Add topics you like to personalize your learning
              </p>
              <form onSubmit={onAddInterest} className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  placeholder="Add interest..."
                  className="input flex-1 text-sm py-2"
                />
                <button
                  type="submit"
                  disabled={saving || !newInterest.trim()}
                  className="btn btn-primary px-3 py-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                </button>
              </form>
              <div className="space-y-2">
                {interests.map((interest) => (
                  <div key={interest.id} className="flex items-center justify-between p-2 bg-[var(--color-bg-secondary)] rounded-lg">
                    <span className="text-sm text-[var(--color-text-primary)]">{interest.topic}</span>
                    <button onClick={() => onRemoveInterest(interest.topic)} className="p-1 hover:bg-[var(--color-bg-tertiary)] rounded">
                      <X className="w-3 h-3 text-[var(--color-text-tertiary)]" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--color-border-subtle)]">
              <p className="text-xs text-[var(--color-text-tertiary)]">
                {user.name} • {user.email}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
