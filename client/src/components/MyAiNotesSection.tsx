import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../services/api';
import { Chip, Icon } from './ui';

interface AiNoteRow {
  _id?: string;
  id?: string;
  title: string;
  content_type: string;
  language: string;
  detail_level: string;
  file_size: number;
  created_at: string;
}

export default function MyAiNotesSection() {
  const [rows, setRows] = useState<AiNoteRow[] | null>(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const load = useCallback(() => {
    api.get('/ai-notes')
      .then((r) => { setRows(r.data.data); setError(''); })
      .catch((e) => setError(errorText(e)));
  }, []);

  useEffect(load, [load]);

  const openOrDownload = async (id: string, mode: 'inline' | 'attachment') => {
    setError('');
    try {
      const res = await api.get(`/ai-notes/${id}/link`, { params: { mode } });
      window.open(res.data.data.url as string, '_blank', 'noopener,noreferrer');
    } catch (e) {
      setError(errorText(e));
    }
  };

  const remove = async (id: string, title: string) => {
    if (!window.confirm(`Delete private AI note "${title}"?`)) return;
    setError(''); setInfo('');
    try {
      await api.delete(`/ai-notes/${id}`);
      setInfo(`Deleted "${title}".`);
      load();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <section className="space-y-3 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">AI notes</h2>
          <p className="text-sm text-ink-soft">Private AI-generated PDFs — visible only to you, never in the public library or approval queue.</p>
        </div>
        <Chip tone="orchid">Private</Chip>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {info && <p role="status" className="rounded-card bg-bridge-mist p-3 text-sm">{info}</p>}
      {rows?.length === 0 && (
        <p className="card text-ink-soft">No saved AI PDFs yet. Use the AI assistant to generate study notes, summaries, explanations, or quizzes and click &ldquo;Save to My notes&rdquo;.</p>
      )}
      {!!rows?.length && (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full text-left">
            <thead className="text-xs uppercase tracking-wider text-ink-soft">
              <tr>{['Title', 'Type', 'Language', 'Size', 'Saved', 'Actions'].map((h) => <th key={h} scope="col" className="px-5 py-3.5">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((n) => {
                const id = n.id ?? n._id ?? '';
                return (
                  <tr key={id} className="border-t border-blush-border hover:bg-blush-page">
                    <td className="px-5 py-4 font-semibold">{n.title}</td>
                    <td className="px-5 py-4 capitalize">{n.content_type}</td>
                    <td className="px-5 py-4 uppercase">{n.language}</td>
                    <td className="px-5 py-4 text-ink-soft">{(n.file_size / 1024).toFixed(1)} KB</td>
                    <td className="px-5 py-4 text-ink-soft">{n.created_at && new Date(n.created_at).toLocaleDateString()}</td>
                    <td className="space-x-2 whitespace-nowrap px-5 py-4">
                      <button className="btn-outline !py-1 text-xs" onClick={() => void openOrDownload(id, 'inline')}>Open</button>
                      <button className="btn-outline !py-1 text-xs" onClick={() => void openOrDownload(id, 'attachment')}><Icon name="download" /> Download</button>
                      <button className="btn-outline !py-1 text-xs text-danger" onClick={() => void remove(id, n.title)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
