import { useEffect, useState } from 'react';
import { api } from '../services/api';

// Teachers belong to a course, so the list only appears once a course is chosen.
export default function TeacherSelect({ courseId, name = 'faculty_id', value, onChange, label = 'Teacher' }:
  { courseId: string; name?: string; value?: string; onChange?: (v: string) => void; label?: string }) {
  const [list, setList] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    if (!courseId) { setList([]); return; }
    api.get(`/courses/${courseId}`).then((r) => setList(r.data.data.teachers ?? [])).catch(() => setList([]));
  }, [courseId]);
  return (
    <label className="block font-semibold">{label}
      <select name={name} className="input" disabled={!courseId} value={value} onChange={(e) => onChange?.(e.target.value)}>
        <option value="">{courseId ? 'Any teacher' : 'Choose a course first'}</option>
        {list.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
    </label>
  );
}
