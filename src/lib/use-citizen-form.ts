import { useCallback, useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { beginCitizenForm } from './citizen-forms.functions';
import { FORM_MIN_MS, type FormKind } from './citizen-form-policy';

export function useCitizenForm(form: FormKind) {
  const begin = useServerFn(beginCitizenForm);
  const [token, setToken] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++generation.current;
    if (timer.current) clearTimeout(timer.current);
    setReady(false); setToken(''); setError(false);
    try {
      const next = await begin({ data: form });
      if (current !== generation.current) return;
      setToken(next);
      timer.current = setTimeout(() => setReady(true), FORM_MIN_MS);
    } catch { if (current === generation.current) setError(true); }
  }, [begin, form]);
  useEffect(() => {
    void refresh();
    return () => { generation.current++; if (timer.current) clearTimeout(timer.current); };
  }, [refresh]);
  return { token, honeypot, setHoneypot, ready, error, refresh };
}