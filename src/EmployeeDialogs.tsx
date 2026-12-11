import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type PointerEvent, type RefObject } from 'react';
import { api, ApiError, errorMessage, type Employee } from './api';
import { Avatar, DepartmentBadge, DepartmentIcon } from './Identity';
import { Icon } from './Icon';

function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
}

function useBackdropDismiss(blocked = false) {
  const startedOnBackdrop = useRef(false);
  return {
    onPointerDown(event: PointerEvent<HTMLDialogElement>) {
      startedOnBackdrop.current = event.isPrimary && event.button === 0 && isBackdrop(event);
    },
    onPointerCancel() { startedOnBackdrop.current = false; },
    onClick(event: MouseEvent<HTMLDialogElement>) {
      if (!blocked && startedOnBackdrop.current && isBackdrop(event)) event.currentTarget.close();
      startedOnBackdrop.current = false;
    },
  };
}

function DepartmentField({ departments, value, onChange, invalid }: {
  departments: string[];
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
}) {
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(-1);
  const search = value.trim().toLocaleLowerCase('ru');
  const matches = departments.filter((item) => item.toLocaleLowerCase('ru').includes(search));
  const visible = expanded && matches.length > 0;

  function closeOptions() {
    setExpanded(false);
    setActive(-1);
  }

  function choose(department: string) {
    onChange(department);
    input.current?.focus();
    closeOptions();
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && visible) {
      event.preventDefault();
      event.stopPropagation();
      closeOptions();
    }
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && matches.length) {
      event.preventDefault();
      setExpanded(true);
      if (event.key === 'ArrowDown') setActive((index) => (index + 1) % matches.length);
      else setActive((index) => index < 0 ? matches.length - 1 : (index - 1 + matches.length) % matches.length);
    }
    if (event.key === 'Enter' && visible && matches[active]) {
      event.preventDefault();
      choose(matches[active]);
    }
  }

  return (
    <div className="department-field">
      <label htmlFor="employee-team">Отдел</label>
      <div className="department-input">
        <input ref={input} id="employee-team" name="staff-team" value={value} role="combobox"
          autoComplete="off" placeholder="Выберите или введите отдел" required maxLength={120}
          aria-autocomplete="list" aria-expanded={visible} aria-controls={visible ? listId : undefined}
          aria-activedescendant={visible && matches[active] ? `${listId}-${active}` : undefined}
          aria-invalid={invalid || undefined}
          onFocus={() => setExpanded(true)} onClick={() => setExpanded(true)} onBlur={closeOptions} onKeyDown={keyDown}
          onChange={(event) => { onChange(event.target.value); setExpanded(true); setActive(-1); }} />
        <Icon name="chevron" size={16} />
        {visible && <ul className="department-options" id={listId} role="listbox" aria-label="Существующие отделы">
          {matches.map((item, index) => <li key={item} id={`${listId}-${index}`} role="option" aria-selected={index === active}
            onPointerDown={(event) => event.preventDefault()} onClick={() => choose(item)}><DepartmentIcon name={item} />{item}</li>)}
        </ul>}
      </div>
    </div>
  );
}

export function EmployeeForm({ departments, onAdded, onSessionEnd }: {
  departments: string[];
  onAdded: () => void;
  onSessionEnd: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [department, setDepartment] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [invalid, setInvalid] = useState('');
  const backdrop = useBackdropDismiss(pending);

  function clearError() {
    setInvalid('');
    setError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const fullName = String(fields.get('staff-entry') ?? '').trim();
    const position = String(fields.get('staff-role') ?? '').trim();
    const required = [
      ['staff-entry', fullName, 'Введите ФИО сотрудника.'],
      ['staff-role', position, 'Введите должность.'],
      ['staff-team', department.trim(), 'Укажите отдел.'],
    ];
    const missing = required.find(([, value]) => !value);
    if (missing) {
      const [name, , message] = missing;
      setInvalid(name);
      setError(message);
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${name}"]`)?.focus();
      return;
    }
    clearError();
    setPending(true);
    try {
      await api('/employees', { method: 'POST', body: JSON.stringify({ fullName, position, department }) });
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
      <button className="button primary add-action" type="button" onClick={() => dialog.current?.showModal()}>
        <Icon name="plus" /> Добавить сотрудника
      </button>
      <dialog className="sheet employee-create" ref={dialog} aria-labelledby="add-title" {...backdrop} onCancel={(event) => {
        if (pending) event.preventDefault();
      }} onClose={() => {
        form.current?.reset();
        setDepartment('');
        clearError();
      }}>
        <form ref={form} id="employee-form" className="sheet-layout" autoComplete="off" noValidate onSubmit={submit}>
          <header className="sheet-head">
            <span className="sheet-mark"><Icon name="personAdd" size={24} /></span>
            <button type="button" autoFocus className="icon-button" aria-label="Закрыть форму" disabled={pending}
              onClick={() => dialog.current?.close()}><Icon name="close" /></button>
            <h2 id="add-title">Добавить сотрудника</h2>
          </header>
          <div className="sheet-fields">
            <label>ФИО<input name="staff-entry" autoComplete="off" maxLength={120} required placeholder="Иванов Иван Иванович"
              aria-invalid={invalid === 'staff-entry' || undefined} onChange={clearError} /></label>
            <label>Должность<input name="staff-role" autoComplete="off" maxLength={120} required placeholder="Например, системный аналитик"
              aria-invalid={invalid === 'staff-role' || undefined} onChange={clearError} /></label>
            <DepartmentField departments={departments} value={department} invalid={invalid === 'staff-team'}
              onChange={(value) => { setDepartment(value); clearError(); }} />
            {error && <p className="error form-error" role="alert">{error}</p>}
          </div>
          <footer className="sheet-footer">
            <button type="button" className="button secondary" disabled={pending} onClick={() => dialog.current?.close()}>Отмена</button>
            <button type="submit" className="button primary" disabled={pending}><Icon name="check" size={17} />{pending ? 'Сохраняем…' : 'Добавить'}</button>
          </footer>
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
  const backdrop = useBackdropDismiss();

  async function copyName(name: string) {
    try {
      await navigator.clipboard.writeText(name);
      setCopyState('ФИО скопировано');
    } catch {
      setCopyState('Не удалось скопировать. Можно выделить ФИО в карточке.');
    }
  }

  return (
    <dialog className="sheet" ref={dialog} aria-labelledby="profile-title" {...backdrop} onClose={() => {
      onClose();
      setCopyState('');
    }}>
      <div className="sheet-layout">
        <header className="sheet-head">
          <span className="sheet-mark"><Icon name="personCard" size={24} /></span>
          <button className="icon-button" type="button" autoFocus aria-label="Закрыть карточку"
            onClick={() => dialog.current?.close()}><Icon name="close" /></button>
          <h2 id="profile-title">Карточка сотрудника</h2>
        </header>
        {employee && <div className="sheet-fields profile-content">
          <div className="profile-person">
            <Avatar name={employee.fullName} large />
            <p className="profile-name">{employee.fullName}</p>
          </div>
          <dl className="profile-fields">
            <div><dt><Icon name="briefcase" size={15} />Должность</dt><dd>{employee.position}</dd></div>
            <div><dt><Icon name="departments" size={15} />Отдел</dt><dd><DepartmentBadge name={employee.department} /></dd></div>
          </dl>
          <button type="button" className="button secondary" onClick={() => void copyName(employee.fullName)}>
            <Icon name="copy" size={16} /> Скопировать ФИО
          </button>
          <p className="copy-status" role="status">{copyState}</p>
        </div>}
      </div>
    </dialog>
  );
}
