import { useEffect, useRef, useState } from 'react';
import { api, ApiError, errorMessage, type Employee } from './api';
import { EmployeeForm, EmployeeProfile } from './EmployeeDialogs';
import { Avatar, Brand } from './Identity';

type DepartmentStat = { department: string; count: number };
type DirectoryData = { employees: Employee[]; departments: string[]; departmentStats: DepartmentStat[] };
type DirectoryProps = {
  email: string;
  loggingOut: boolean;
  accountError: string;
  onLogout: () => void;
  onSessionEnd: () => void;
};

export function Directory({ email, loggingOut, accountError, onLogout, onSessionEnd }: DirectoryProps) {
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('');
  const [data, setData] = useState<DirectoryData>({ employees: [], departments: [], departmentStats: [] });
  const [refresh, setRefresh] = useState(0);
  const [pending, setPending] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const profile = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const total = data.departmentStats.reduce((sum, item) => sum + item.count, 0);
  const filtersActive = Boolean(query || department);
  const haveStats = data.departments.length > 0 || (!pending && !error);

  useEffect(() => {
    const controller = new AbortController();
    setPending(true);
    setError('');
    const params = new URLSearchParams({ q: query, department });
    api<DirectoryData>(`/employees?${params}`, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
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

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'k' || (!event.metaKey && !event.ctrlKey) || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      search.current?.focus();
    }
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  function employeeAdded() {
    setQuery('');
    setDepartment('');
    setRefresh((value) => value + 1);
    setNotice('Сотрудник добавлен.');
  }

  function selectDepartment(value: string) {
    setDepartment(value);
    setNotice('');
  }

  function clearFilters() {
    setQuery('');
    selectDepartment('');
    search.current?.focus();
  }

  function openEmployee(employee: Employee) {
    setSelectedEmployee(employee);
    profile.current?.showModal();
  }

  return (
    <div className="workspace">
      <header className="topbar">
        <Brand />
        <div className="topbar-account">
          <div className="account"><Avatar name={email} tone={2} /><span title={email}>{email}</span></div>
          <button type="button" className="button secondary logout" disabled={loggingOut} onClick={onLogout}>
            <span className="icon icon-exit" aria-hidden="true" /> Выйти
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <nav className="department-nav" aria-label="Фильтр по отделам">
          <button type="button" aria-pressed={!department} onClick={() => selectDepartment('')}>
            <span className="icon icon-user" aria-hidden="true" /> <span>Все сотрудники</span><span className="nav-count">{total}</span>
          </button>
          <p className="nav-label">Отделы</p>
          {data.departmentStats.map((item, index) => (
            <button type="button" key={item.department} aria-pressed={department === item.department}
              onClick={() => selectDepartment(item.department)}>
              <span className={`department-dot tone-${index % 5}`} aria-hidden="true" />
              <span>{item.department}</span><span className="nav-count">{item.count}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="directory-shell">
        {accountError && <p className="error account-error" role="alert">{accountError}</p>}
        <div className="page-heading">
          <h1>Список сотрудников</h1>
          <EmployeeForm departments={data.departments} onAdded={employeeAdded} onSessionEnd={onSessionEnd} />
        </div>
        <dl className="directory-stats">
          <div className="metric">
            <dt><span className="metric-icon tone-2" aria-hidden="true"><span className="icon icon-user" /></span>Всего сотрудников</dt>
            <dd>{haveStats ? total : '–'}</dd>
          </div>
          <div className="metric">
            <dt><span className="metric-icon tone-0" aria-hidden="true"><span className="icon icon-grid" /></span>Отделы</dt>
            <dd>{haveStats ? data.departments.length : '–'}</dd>
          </div>
        </dl>

        <section className="directory-panel" aria-label="Справочник сотрудников">
          <div className="filters">
            <label className="search-field">
              <span className="visually-hidden">Поиск по ФИО</span>
              <span className="icon icon-search" aria-hidden="true" />
              <input ref={search} type="search" value={query} maxLength={120} placeholder="Поиск по ФИО"
                aria-keyshortcuts="Control+k Meta+k" onChange={(event) => { setQuery(event.target.value); setNotice(''); }} />
              {!query && <kbd aria-hidden="true">Ctrl / ⌘ K</kbd>}
            </label>
            <label className="mobile-department"><span className="visually-hidden">Отдел</span>
              <select value={department} onChange={(event) => selectDepartment(event.target.value)}>
                <option value="">Все отделы</option>
                {data.departments.map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
            {filtersActive && <button className="button secondary" type="button" onClick={clearFilters}>Сбросить</button>}
          </div>
          {notice && <p className="notice" role="status">{notice}</p>}
          {error ? (
            <div className="list-message" role="alert">
              <p>{error}</p><button className="button secondary" type="button" onClick={() => setRefresh((value) => value + 1)}>Повторить</button>
            </div>
          ) : (
            <>
              <div className="table-wrap" aria-busy={pending}>
                <table role="table">
                  <thead><tr><th scope="col">ФИО</th><th scope="col">Должность</th><th scope="col">Отдел</th></tr></thead>
                  <tbody>
                    {data.employees.map((employee) => (
                      <tr key={employee.id} role="row">
                        <th scope="row" role="rowheader">
                          <button type="button" className="employee-link" aria-haspopup="dialog" onClick={() => openEmployee(employee)}>
                            <Avatar name={employee.fullName} tone={employee.id} /><span>{employee.fullName}</span>
                            <span className="icon icon-chevron" aria-hidden="true" />
                          </button>
                        </th>
                        <td className="employee-position" role="cell">{employee.position}</td>
                        <td className="employee-department" role="cell"><span className="department">{employee.department}</span></td>
                      </tr>
                    ))}
                    {!pending && !data.employees.length && <tr className="empty-row"><td colSpan={3}>
                      <div className="list-message"><strong>Сотрудники не найдены.</strong><p>Попробуйте изменить поиск или сбросить фильтр.</p></div>
                    </td></tr>}
                  </tbody>
                </table>
              </div>
              <p className="result-count" role="status">{pending ? 'Загружаем…' : `Найдено: ${data.employees.length}`}</p>
            </>
          )}
        </section>
      </main>
      <EmployeeProfile dialog={profile} employee={selectedEmployee} onClose={() => setSelectedEmployee(null)} />
    </div>
  );
}
