'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import { useTranslation } from '@/lib/i18n';
import { getMessages, sendMessage, markMessagesRead, createGameInvite } from '@/lib/friends';

interface FriendChatProps {
  userId: string;
  friend: { id: string; username: string; avatar_url: string; elo_rating: number };
  onClose: () => void;
  onInvite: (friendId: string) => void;
}

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  text: string;
  created_at: string;
  read: boolean;
}

export default function FriendChat({ userId, friend, onClose, onInvite }: FriendChatProps) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sendError, setSendError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [inviteSending, setInviteSending] = useState(false);
  const [inviteSentCode, setInviteSentCode] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const msgs = await getMessages(userId, friend.id);
      if (!active) return;
      setMessages(msgs as Message[]);
      setLoading(false);
      await markMessagesRead(userId, friend.id);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    };
    load();

    const channel = supabase.channel(`dm:${[userId, friend.id].sort().join(':')}`);

    channel
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages', filter: 'receiver_id=eq.' + userId,
      }, ({ new: row }) => {
        const msg = row as Message;
        if (msg.sender_id !== friend.id || msg.receiver_id !== userId) return;
        setMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, msg]);
        markMessagesRead(userId, friend.id);
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      })
      .on('broadcast', { event: 'GAME_INVITE' }, ({ payload }) => {
        if (payload.from === friend.id) {
          const inviteMsg: Message = {
            id: `invite-${Date.now()}`,
            sender_id: friend.id,
            receiver_id: userId,
            text: `[INVITE:${payload.invite_code}]`,
            created_at: new Date().toISOString(),
            read: true,
          };
          setMessages((prev) => [...prev, inviteMsg]);
          setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
        }
      })
      .subscribe();

    return () => { active = false; void supabase.removeChannel(channel); };
  }, [userId, friend.id]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text) return;

    const msg: Message = {
      id: `temp-${Date.now()}`,
      sender_id: userId,
      receiver_id: friend.id,
      text,
      created_at: new Date().toISOString(),
      read: false,
    };
    setMessages((prev) => [...prev, msg]);
    setInput('');

    const { error } = await sendMessage(userId, friend.id, text);
    if (error) {
      setMessages(prev => prev.filter(m => m.id !== msg.id));
      setInput(current => current || text);
      setSendError(true);
      return;
    }
    setSendError(false);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  const handleInvite = async () => {
    if (inviteSending || inviteSentCode) return;
    setInviteSending(true);

    const { data } = await createGameInvite(userId, friend.id, 5, 0);
    if (data) {
      const inviteText = `[INVITE:${data.invite_code}]`;
      await sendMessage(userId, friend.id, inviteText);
      const inviteMsg: Message = {
        id: `invite-${Date.now()}`,
        sender_id: userId,
        receiver_id: friend.id,
        text: inviteText,
        created_at: new Date().toISOString(),
        read: false,
      };
      setMessages(prev => [...prev, inviteMsg]);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

      setInviteSentCode(data.invite_code);

      const inviteChannel = supabase.channel(`invite:${data.id}`);
      inviteChannel.on('broadcast', { event: 'ACCEPTED' }, () => {
        window.location.href = `/game/friend?mode=friend&session=${data.id}&color=white&tc_min=${data.tc_min ?? 5}&tc_inc=${data.tc_inc ?? 0}`;
      }).subscribe();
    }
    setInviteSending(false);
  };

  const renderMessage = (msg: Message) => {
    const isMe = msg.sender_id === userId;
    const code = /^\[INVITE:([A-Z0-9]{6})\]$/.exec(msg.text)?.[1];

    if (code) {
      return (
        <motion.div key={msg.id} className="flex justify-center my-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="px-4 py-3 rounded-xl text-center" style={{ background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.3)' }}>
            <div className="text-sm text-yellow-400 font-semibold mb-1">
              {isMe ? 'Вы отправили приглашение' : `${friend.username} приглашает в игру`}
            </div>
            {!isMe && (
              <button
                onClick={() => window.location.href = `/invite/${code}`}
                className="px-4 py-1.5 rounded-lg text-sm font-semibold text-black"
                style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}
              >
                Принять
              </button>
            )}
          </div>
        </motion.div>
      );
    }

    return (
      <motion.div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
        <div
          className="max-w-[80%] px-3 py-2 rounded-xl text-sm"
          style={isMe
            ? { background: 'rgba(124,58,237,0.7)', color: 'white', borderRadius: '14px 14px 4px 14px' }
            : { background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.85)', borderRadius: '14px 14px 14px 4px' }
          }
        >
          <div className="break-words">{msg.text}</div>
          {typeof window !== 'undefined' && msg.text.split(/\s+/).includes(window.location.origin + '/palace') && (
            <a href="/palace" target="_blank" rel="noopener noreferrer" className="underline font-semibold">
              Войти во дворец ↗
            </a>
          )}
          <div className="text-xs opacity-40 mt-0.5 text-right">
            {new Date(msg.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <motion.div
      className="flex flex-col h-full"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
    >
      <div className="flex items-center gap-3 p-4 border-b border-white/10">
        <button onClick={onClose} className="text-white/40 hover:text-white/80 transition-colors">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <div className="w-9 h-9 rounded-full overflow-hidden border border-yellow-500/40 flex-shrink-0">
          {friend.avatar_url ? (
            <Image src={friend.avatar_url} alt={friend.username} width={36} height={36} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-yellow-500/20 flex items-center justify-center text-sm font-bold text-yellow-400">
              {friend.username[0]?.toUpperCase()}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold truncate">{friend.username}</div>
          <div className="text-xs text-yellow-400">ELO {friend.elo_rating}</div>
        </div>
        <motion.button
          onClick={handleInvite}
          disabled={inviteSending || !!inviteSentCode}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex-shrink-0 disabled:opacity-50 ${inviteSentCode ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'text-black'}`}
          style={inviteSentCode ? {} : { background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}
          whileHover={!inviteSentCode ? { scale: 1.05 } : {}} whileTap={!inviteSentCode ? { scale: 0.95 } : {}}
        >
          {inviteSending ? '⏳...' : inviteSentCode ? '✅ Отправлено' : 'Пригласить'}
        </motion.button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {loading ? (
          <div className="flex items-center justify-center h-full text-white/30 text-sm">{t('loading')}</div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-white/25 text-sm">{t('start_chat')}</div>
        ) : (
          messages.map(renderMessage)
        )}
        <div ref={endRef} />
      </div>

      {sendError && <span role="alert" className="px-3 text-xs text-red-400">Не отправлено. Повтори попытку.</span>}
      <div className="flex gap-2 px-3 py-3 border-t border-white/10 flex-shrink-0">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Написать..."
          maxLength={200}
          className="flex-1 rounded-xl px-3 py-2 text-sm text-white placeholder-white/30 border border-white/10 focus:border-purple-500/50 focus:outline-none"
          style={{ background: 'rgba(255,255,255,0.08)' }}
        />
        <motion.button
          onClick={handleSend}
          disabled={!input.trim()}
          className="w-9 h-9 rounded-xl flex items-center justify-center disabled:opacity-30 flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #7c3aed, #2563eb)' }}
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
        >
          ➤
        </motion.button>
      </div>
    </motion.div>
  );
}
