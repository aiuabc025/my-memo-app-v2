import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const getOrCreateSessionId = () => {
  let sessionId = localStorage.getItem('app-session-id');
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem('app-session-id', sessionId);
  }
  return sessionId;
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: {
    headers: {
      'x-session-id': getOrCreateSessionId(),
    },
  },
});

export type ExecutedMemo = {
  id: string;
  content: string;
  completed_at: string;
  created_at: string;
  session_id: string;
  user_id: string | null;
};

export const migrateGuestMemosToUser = async (userId: string) => {
  const sessionId = localStorage.getItem('app-session-id');

  if (!sessionId) return;

  const { data: guestMemos } = await supabase
    .from('executed_memos')
    .select('*')
    .eq('session_id', sessionId)
    .is('user_id', null);

  if (guestMemos && guestMemos.length > 0) {
    const updates = guestMemos.map((memo) => ({
      id: memo.id,
      user_id: userId,
      session_id: memo.session_id,
    }));

    await supabase
      .from('executed_memos')
      .upsert(updates, { onConflict: 'id' });
  }
};
