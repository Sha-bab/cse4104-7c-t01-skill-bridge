import { FormEvent, useEffect, useRef, useState } from 'react';
import { api, errorText } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/Realtime';
import { idOf, nameOf } from '../components/ui';

const byTime = (a: any, b: any) => +new Date(a.created_at) - +new Date(b.created_at);

export default function Chat() {
  const { user } = useAuth();
  const { socket } = useRealtime();
  const [convs, setConvs] = useState<any[] | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get('/conversations').then((r) => { setConvs(r.data.data); if (r.data.data[0]) setActive(r.data.data[0]._id); }).catch((e) => setError(errorText(e)));
  }, []);
  useEffect(() => {
    if (!active) return;
    api.get(`/conversations/${active}/messages`, { params: { limit: 50 } })
      .then((r) => setMsgs([...r.data.data].sort(byTime))).catch((e) => setError(errorText(e)));
  }, [active]);
  useEffect(() => {
    if (!socket) return;
    const onNew = (p: any) => {
      const m = p.message ?? p;
      if (idOf(m.conversation_id) !== active) return;
      setMsgs((cur) => (cur.some((x) => x._id === m._id) ? cur : [...cur, m].sort(byTime)));
    };
    socket.on('message:new', onNew);
    return () => { socket.off('message:new', onNew); };
  }, [socket, active]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const message_text = text.trim();
    if (!message_text || !active) return;
    setError('');
    const add = (m: any) => setMsgs((cur) => (cur.some((x) => x._id === m._id) ? cur : [...cur, m].sort(byTime)));
    if (socket?.connected) {
      socket.timeout(5000).emit('message:send', { conversation_id: active, message_text }, (err: any, res: any) => {
        if (err || !res?.ok) setError(res?.error?.message ?? 'Message not sent. Try again.');
        else { add(res.message); setText(''); }
      });
    } else {
      try { add((await api.post(`/conversations/${active}/messages`, { message_text })).data.data); setText(''); }
      catch (err) { setError(errorText(err)); }
    }
  };

  const other = (c: any) => nameOf((c.participants ?? []).find((p: any) => idOf(p) !== user?.id), 'Conversation');
  return (
    <section className="space-y-3">
      <h1>Chat</h1>
      {error && <p role="alert" className="error">{error}</p>}
      {convs?.length === 0 && <p className="card">No conversations yet. One opens when a mentor is selected on a skill request.</p>}
      {!!convs?.length && <div className="grid gap-4 md:grid-cols-[16rem_1fr]">
        <ul className="space-y-2" aria-label="Conversations">
          {convs.map((c) => (
            <li key={c._id}><button onClick={() => setActive(c._id)} aria-current={active === c._id}
              className={`w-full rounded-btn px-3 py-2 text-left font-semibold ${active === c._id ? 'bg-bridge-mist text-bridge-deep' : 'bg-white hover:bg-blush-page'}`}>{other(c)}</button></li>
          ))}
        </ul>
        <div className="card flex h-[28rem] flex-col">
          <div className="flex-1 space-y-2 overflow-y-auto" aria-live="polite">
            {msgs.length === 0 && <p className="text-ink-soft">Say hello and agree on a time.</p>}
            {msgs.map((m) => {
              const mine = idOf(m.sender_id) === user?.id;
              return <p key={m._id} className={`w-fit max-w-[80%] rounded-card px-3 py-2 ${mine ? 'ml-auto bg-bridge-deep text-white' : 'bg-blush-page'}`}>{m.message_text}</p>;
            })}
            <div ref={end} />
          </div>
          <form onSubmit={send} className="mt-3 flex gap-2">
            <input className="input !mt-0" aria-label="Message" placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} />
            <button className="btn" disabled={!text.trim()}>Send</button>
          </form>
        </div>
      </div>}
    </section>
  );
}
