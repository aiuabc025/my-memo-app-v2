import { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

type AuthModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export const AuthModal = ({ isOpen, onClose }: AuthModalProps) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn, signUp } = useAuth();

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error } = mode === 'signin'
      ? await signIn(email, password)
      : await signUp(email, password);

    setLoading(false);

    if (error) {
      setError(error.message);
    } else {
      setEmail('');
      setPassword('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/80"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md bg-black border border-gray-800 p-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" strokeWidth={1} />
        </button>

        <div className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-light tracking-wider">
              {mode === 'signin' ? 'SIGN IN' : 'SIGN UP'}
            </h2>
            <p className="text-xs text-gray-500 font-light">
              {mode === 'signin'
                ? 'あなたの実行記録にアクセス'
                : '新しいアカウントを作成'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs text-gray-500 font-light tracking-wide">
                EMAIL
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-black text-white border border-gray-800 focus:border-white outline-none px-4 py-3 text-sm font-light transition-colors"
                placeholder="your@email.com"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs text-gray-500 font-light tracking-wide">
                PASSWORD
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-black text-white border border-gray-800 focus:border-white outline-none px-4 py-3 text-sm font-light transition-colors"
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>

            {error && (
              <p className="text-xs text-red-500 font-light">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 border border-white text-white font-light tracking-widest hover:bg-white hover:text-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '処理中...' : mode === 'signin' ? 'SIGN IN' : 'SIGN UP'}
            </button>
          </form>

          <div className="text-center">
            <button
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setError('');
              }}
              className="text-xs text-gray-500 hover:text-gray-300 font-light transition-colors"
            >
              {mode === 'signin'
                ? 'アカウントを作成'
                : '既にアカウントをお持ちの方'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
