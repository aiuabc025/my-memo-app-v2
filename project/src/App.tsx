import { useState, useEffect, useRef } from 'react';
import { Clock, CheckCircle2, Menu, X, User, LogOut } from 'lucide-react';
import { supabase, type ExecutedMemo, migrateGuestMemosToUser } from './lib/supabase';
import { useAuth } from './contexts/AuthContext';
import { AuthModal } from './components/AuthModal';

type AppState = 'input' | 'executing' | 'failed' | 'completed';

function App() {
  const [state, setState] = useState<AppState>('input');
  const [memo, setMemo] = useState('');
  const [timeRemaining, setTimeRemaining] = useState(300);
  const [history, setHistory] = useState<ExecutedMemo[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const { user, signOut, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      loadHistory();
    }
  }, [user, loading]);

  useEffect(() => {
    if (user) {
      migrateGuestMemosToUser(user.id).then(() => {
        loadHistory();
      });
    }
  }, [user]);

  useEffect(() => {
    if (state === 'executing') {
      timerRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setState('failed');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [state]);

  const loadHistory = async () => {
    const { data, error } = await supabase
      .from('executed_memos')
      .select('*')
      .order('completed_at', { ascending: false });

    if (!error && data) {
      setHistory(data);
    }
  };

  const handleStartExecution = () => {
    if (memo.trim()) {
      setState('executing');
      setTimeRemaining(300);
    }
  };

  const handleComplete = async () => {
    if (timerRef.current) clearInterval(timerRef.current);

    const sessionId = localStorage.getItem('app-session-id') || '';

    await supabase.from('executed_memos').insert({
      content: memo,
      completed_at: new Date().toISOString(),
      session_id: sessionId,
      user_id: user?.id || null,
    });

    await loadHistory();
    setState('completed');

    setTimeout(() => {
      setState('input');
      setMemo('');
      setTimeRemaining(300);
    }, 2000);
  };

  const handleSignOut = async () => {
    await signOut();
    await loadHistory();
  };

  const handleNewMemo = () => {
    setState('input');
    setMemo('');
    setTimeRemaining(300);
  };

  const handleClearAll = async () => {
    const { data } = await supabase.from('executed_memos').select('id');
    if (data) {
      const ids = data.map((item) => item.id);
      await supabase.from('executed_memos').delete().in('id', ids);
      await loadHistory();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatHistoryTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="text-gray-500 font-light text-sm">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex">
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />

      <aside className={`
        fixed lg:static inset-0 z-50 lg:z-auto
        w-80 bg-black border-r border-gray-900
        transform transition-transform duration-300 ease-in-out
        ${showHistory ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        flex flex-col
      `}>
        <div className="flex items-center justify-between p-6 border-b border-gray-900">
          <h2 className="text-sm font-light tracking-widest">EXECUTED LOG</h2>
          <button
            onClick={() => setShowHistory(false)}
            className="lg:hidden text-gray-500 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1} />
          </button>
        </div>

        {user && (
          <div className="px-6 py-4 border-b border-gray-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <User className="w-4 h-4 text-gray-500" strokeWidth={1} />
                <p className="text-xs text-gray-500 font-light truncate">
                  {user.email}
                </p>
              </div>
              <button
                onClick={handleSignOut}
                className="text-gray-700 hover:text-gray-500 transition-colors"
              >
                <LogOut className="w-4 h-4" strokeWidth={1} />
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {history.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-xs text-gray-700 font-light">まだ実行された記録はない</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-900">
              {history.map((item) => (
                <div key={item.id} className="p-6 space-y-2 hover:bg-gray-950 transition-colors">
                  <p className="text-sm font-light text-gray-300 leading-relaxed">
                    {item.content}
                  </p>
                  <p className="text-xs text-gray-700 font-light">
                    {formatHistoryTime(item.completed_at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 border-t border-gray-900">
          <button
            onClick={handleClearAll}
            disabled={history.length === 0}
            className="w-full py-2 text-xs text-gray-700 hover:text-gray-500 font-light tracking-wider transition-colors disabled:text-gray-900 disabled:hover:text-gray-900"
          >
            CLEAR ALL
          </button>
        </div>
      </aside>

      {showHistory && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setShowHistory(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <div className="lg:hidden fixed top-6 left-6 right-6 z-30 flex items-center justify-between">
          <button
            onClick={() => setShowHistory(true)}
            className="text-gray-500 hover:text-white transition-colors"
          >
            <Menu className="w-6 h-6" strokeWidth={1} />
          </button>

          {!user && (
            <button
              onClick={() => setShowAuthModal(true)}
              className="text-gray-500 hover:text-white transition-colors"
            >
              <User className="w-6 h-6" strokeWidth={1} />
            </button>
          )}
        </div>

        <div className="hidden lg:flex items-center justify-end p-6">
          {!user && (
            <button
              onClick={() => setShowAuthModal(true)}
              className="flex items-center space-x-2 text-gray-500 hover:text-white transition-colors"
            >
              <User className="w-5 h-5" strokeWidth={1} />
              <span className="text-xs font-light tracking-wide">SIGN IN</span>
            </button>
          )}
        </div>

        {state === 'input' && (
          <div className="flex-1 flex flex-col p-6 lg:p-12">
            <div className="flex-1 flex flex-col space-y-8 justify-center max-w-2xl mx-auto w-full">
              <div className="space-y-2">
                <h1 className="text-2xl font-extralight tracking-wider">IMMEDIATE EXECUTION</h1>
                <p className="text-sm text-gray-500 font-light">5分以内に実行せよ。さもなくば消去される。</p>
              </div>

              <textarea
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="今すぐ実行すべきことを入力..."
                className="w-full h-64 bg-black text-white border border-gray-800 focus:border-white outline-none p-6 text-lg font-light resize-none transition-colors"
                autoFocus
              />

              <button
                onClick={handleStartExecution}
                disabled={!memo.trim()}
                className="w-full py-4 border border-white text-white font-light tracking-widest hover:bg-white hover:text-black transition-all disabled:border-gray-800 disabled:text-gray-800 disabled:hover:bg-black disabled:hover:text-gray-800"
              >
                実行開始
              </button>
            </div>
          </div>
        )}

        {state === 'executing' && (
          <div className="flex-1 flex flex-col p-6 lg:p-12 space-y-12 justify-center items-center">
            <div className="space-y-8 text-center">
              <Clock className="w-12 h-12 mx-auto text-white animate-pulse" strokeWidth={1} />

              <div className="space-y-2">
                <p className="text-sm text-gray-500 font-light tracking-wide">REMAINING TIME</p>
                <p className="text-6xl font-extralight tracking-wider tabular-nums">
                  {formatTime(timeRemaining)}
                </p>
              </div>

              <div className="max-w-md mx-auto">
                <p className="text-base font-light text-gray-300 leading-relaxed whitespace-pre-wrap">
                  {memo}
                </p>
              </div>
            </div>

            <button
              onClick={handleComplete}
              className="w-full max-w-md py-4 border border-white text-white font-light tracking-widest hover:bg-white hover:text-black transition-all"
            >
              完了報告
            </button>
          </div>
        )}

        {state === 'failed' && (
          <div className="flex-1 flex flex-col p-6 lg:p-12 justify-center items-center space-y-12">
            <div className="space-y-6 text-center max-w-md">
              <p className="text-gray-600 font-light text-lg">
                このメモは消去されました。
              </p>
              <p className="text-gray-800 text-sm font-light">
                実行に値しないアイデアだった。
              </p>
            </div>

            <button
              onClick={handleNewMemo}
              className="w-full max-w-md py-4 border border-gray-800 text-gray-500 font-light tracking-widest hover:border-gray-700 hover:text-gray-400 transition-all"
            >
              次のメモへ
            </button>
          </div>
        )}

        {state === 'completed' && (
          <div className="flex-1 flex flex-col p-6 lg:p-12 justify-center items-center">
            <div className="space-y-6 text-center">
              <CheckCircle2 className="w-16 h-16 mx-auto text-white" strokeWidth={1} />
              <p className="text-xl font-light tracking-wide">実行完了</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
