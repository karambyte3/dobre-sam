import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from './api.js';

// Списъкът на свързаните възрастни + избраният (от ?elder=ID или първият)
export function useElders() {
  const [params] = useSearchParams();
  const [elders, setElders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/dashboard')
      .then((d) => setElders(d.elders))
      .catch((err) => setError(err.message));
  }, []);

  const wanted = Number(params.get('elder'));
  const selected = elders?.find((e) => e.id === wanted) || elders?.[0] || null;
  return { elders, selected, error };
}
