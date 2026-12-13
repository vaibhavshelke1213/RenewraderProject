import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { calculateMonthlyTotal, sortSubscriptions } from '../utils/subscriptionUtils.js';
import { useAuth } from '../context/AuthContext.jsx';

function subscriptionPayload({ name, amount, cycle, nextRenewal, reminderAt }) {
  return { name, amount: Number(amount), cycle, nextRenewal, reminderAt };
}

export function useSubscriptions() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const mutationLock = useRef(false);
  const requestVersion = useRef(0);

  async function refresh(signal) {
    const version = ++requestVersion.current;
    const result = await api('', 'GET', undefined, { signal, token });
    if (version === requestVersion.current) {
      setData(result);
      setError('');
    }
    return result;
  }

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const version = ++requestVersion.current;

    api('', 'GET', undefined, { signal: controller.signal, token })
      .then((result) => {
        if (active && version === requestVersion.current) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((requestError) => {
        if (active && requestError.kind !== 'aborted') {
          setError(requestError.message);
          setLoading(false);
        }
      });

    return () => {
      active = false;
      requestVersion.current += 1;
      controller.abort();
    };
  }, [token]);

  async function runMutation(action, applyResult) {
    if (mutationLock.current) return false;
    mutationLock.current = true;
    setBusy(true);
    setError('');
    let succeeded = false;

    try {
      const result = await action();
      succeeded = true;
      applyResult(result);
      try {
        await refresh();
      } catch (refreshError) {
        setError(`The change was saved, but refreshing the list failed: ${refreshError.message}`);
      }
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return succeeded;
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  async function create(form) {
    return runMutation(
      () => api('', 'POST', subscriptionPayload(form), { token }),
      (saved) => {
        setData((current) => {
          const items = (current?.items || []).filter((item) => item._id !== saved._id);
          const sorted = sortSubscriptions([...items, saved]);
          return { items: sorted, monthlyTotal: calculateMonthlyTotal(sorted) };
        });
      },
    );
  }

  async function update(id, form) {
    return runMutation(
      () => api(`/${id}`, 'PUT', subscriptionPayload(form), { token }),
      (saved) => {
        setData((current) => {
          const items = (current?.items || []).filter((item) => item._id !== saved._id);
          const sorted = sortSubscriptions([...items, saved]);
          return { items: sorted, monthlyTotal: calculateMonthlyTotal(sorted) };
        });
      },
    );
  }

  async function remove(id) {
    return runMutation(
      async () => {
        await api(`/${id}`, 'DELETE', undefined, { token });
        return id;
      },
      (deletedId) => {
        setData((current) => {
          if (!current) return current;
          const items = current.items.filter((item) => item._id !== deletedId);
          return { items, monthlyTotal: calculateMonthlyTotal(items) };
        });
      },
    );
  }

  function clearError() {
    setError('');
  }

  return { data, loading, error, busy, refresh, create, update, remove, clearError };
}
