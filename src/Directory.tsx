import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, errorMessage, type Employee } from './api';

type DirectoryData = { employees: Employee[]; departments: string[] };

function EmployeeDialog({ departments, onAdded, onSessionEnd }: {
  departments: string[];
  onAdded: () => void;
  onSessionEnd: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError('');
    setPending(true);
    try {
      await api('/employees', { method: 'POST', body: JSON.stringify(Object.fromEntries(fields)) });
      dialog.current?.close();
      onAdded();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) onSessionEnd();
      else setError(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button className="button primary" type="button" onClick={() => dialog.current?.showModal()}>
        <span aria-hidden="true">＋</span> Добавить сотрудника
      </button>
      <dialog ref={dialog} aria-labelledby="add-title" onCancel={(event) => {
        if (pending) event.preventDefault();
      }} onClose={() => {
        form.current?.reset();
        setError('');
      }}>
        <h2 id="add-title">Добавить сотрудника</h2>
        <form ref={form} className="form-stack" onSubmit={submit}>
          <label>ФИО<input name="fullName" autoFocus maxLength={120} required /></label>
          <label>Должность<input name="position" maxLength={120} required /></label>
          <label>Отдел<input name="department" list="department-options" maxLength={120} required /></label>
          <datalist id="department-options">{departments.map((name) => <option key={name} value={name} />)}</datalist>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button type="button" className="button secondary" disabled={pending} onClick={() => dialog.current?.close()}>
              Отмена
            </button>
            <button type="submit" className="button primary" disabled={pending}>{pending ? 'Сохраняем…' : 'Добавить'}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function Directory({ onSessionEnd }: { onSessionEnd: () => void }) {
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('');
  const [data, setData] = useState<DirectoryData>({ employees: [], departments: [] });
  const [refresh, setRefresh] = useState(0);
  const [pending, setPending] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setPending(true);
    setError('');
    const params = new URLSearchParams({ q: query, department });
    api<DirectoryData>(`/employees?${params}`, { signal: controller.signal })
      .then(setData)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) onSessionEnd();
        else setError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setPending(false);
      });
    return () => controller.abort();
  }, [query, department, refresh, onSessionEnd]);

  function employeeAdded() {
    setQuery('');
    setDepartment('');
    setRefresh((value) => value + 1);
    setNotice('Сотрудник добавлен.');
  }

  function clearFilters() {
    setQuery('');
    setDepartment('');
    setNotice('');
  }

  return (
    <main className="directory-shell">
      <div className="page-heading">
        <h1>Список сотрудников</h1>
        <EmployeeDialog departments={data.departments} onAdded={employeeAdded} onSessionEnd={onSessionEnd} />
      </div>
      <section className="directory-panel" aria-label="Справочник сотрудников">
        <div className="filters">
          <label>Поиск по ФИО<input type="search" value={query} maxLength={120} placeholder="Введите имя или фамилию"
            onChange={(event) => { setQuery(event.target.value); setNotice(''); }} /></label>
          <label>Отдел<select value={department} onChange={(event) => { setDepartment(event.target.value); setNotice(''); }}>
            <option value="">Все отделы</option>
            {data.departments.map((name) => <option key={name}>{name}</option>)}
          </select></label>
          {(query || department) && <button className="button secondary" type="button" onClick={clearFilters}>Сбросить</button>}
        </div>
        {notice && <p className="notice" role="status">{notice}</p>}
        {error ? (
          <div className="list-message" role="alert">
            <p>{error}</p><button className="button secondary" type="button" onClick={() => setRefresh((value) => value + 1)}>Повторить</button>
          </div>
        ) : (
          <div aria-busy={pending}>
            <p className="result-count" role="status">{pending ? 'Загружаем…' : `Найдено: ${data.employees.length}`}</p>
            <div className="table-wrap">
              <table>
                <thead><tr><th scope="col">ФИО</th><th scope="col">Должность</th><th scope="col">Отдел</th></tr></thead>
                <tbody>
                  {data.employees.map((employee) => (
                    <tr key={employee.id}>
                      <th scope="row">{employee.fullName}</th>
                      <td>{employee.position}</td>
                      <td><span className="department">{employee.department}</span></td>
                    </tr>
                  ))}
                  {!pending && !data.employees.length && <tr><td className="list-message" colSpan={3}>Сотрудники не найдены.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
