import { useRef, useState, type FormEvent, type RefObject } from 'react';
import { api, ApiError, errorMessage, type Employee } from './api';
import { Avatar } from './Identity';

export function EmployeeForm({ departments, onAdded, onSessionEnd }: {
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
      <button className="button primary hero-action" type="button" onClick={() => dialog.current?.showModal()}>
        <span className="icon icon-plus" aria-hidden="true" /> Добавить сотрудника
      </button>
      <dialog className="employee-form" ref={dialog} aria-labelledby="add-title" onCancel={(event) => {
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
            <button type="button" className="button secondary" disabled={pending} onClick={() => dialog.current?.close()}>Отмена</button>
            <button type="submit" className="button primary" disabled={pending}>{pending ? 'Сохраняем…' : 'Добавить'}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function EmployeeProfile({ dialog, employee, onClose }: {
  dialog: RefObject<HTMLDialogElement | null>;
  employee: Employee | null;
  onClose: () => void;
}) {
  const [copyState, setCopyState] = useState('');

  async function copyName(name: string) {
    try {
      await navigator.clipboard.writeText(name);
      setCopyState('ФИО скопировано');
    } catch {
      setCopyState('Не удалось скопировать. Можно выделить ФИО в карточке.');
    }
  }

  return (
    <dialog className="employee-profile" ref={dialog} aria-labelledby="profile-title" onClose={() => {
      onClose();
      setCopyState('');
    }}>
      <header className="profile-top">
        <h2 id="profile-title">Карточка сотрудника</h2>
        <button className="button icon-button" type="button" autoFocus aria-label="Закрыть карточку"
          onClick={() => dialog.current?.close()}><span className="icon icon-close" aria-hidden="true" /></button>
      </header>
      {employee && (
        <div className="profile-content">
          <div className="profile-person">
            <Avatar name={employee.fullName} tone={employee.id} large />
            <p className="profile-name">{employee.fullName}</p>
          </div>
          <dl className="profile-fields">
            <div><dt>Должность</dt><dd>{employee.position}</dd></div>
            <div><dt>Отдел</dt><dd>{employee.department}</dd></div>
          </dl>
          <button type="button" className="button secondary" onClick={() => void copyName(employee.fullName)}>
            <span className="icon icon-copy" aria-hidden="true" /> Скопировать ФИО
          </button>
          <p className="copy-status" role="status">{copyState}</p>
        </div>
      )}
    </dialog>
  );
}
