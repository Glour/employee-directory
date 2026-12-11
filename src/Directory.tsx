import { useEffect, useRef, useState } from 'react';
import { api, ApiError, errorMessage, type Employee } from './api';
import { EmployeeForm, EmployeeProfile } from './EmployeeDialogs';
import { Avatar, Brand, DepartmentBadge, DepartmentIcon } from './Identity';
import { EmptyDirectoryIllustration, Icon } from './Icon';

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
  const [view, setView] = useState<'list' | 'cards'>('list');
  const [department, setDepartment] = useState('');
  const [data, setData] = useState<DirectoryData & { appliedDepartment: string }>({
    employees: [], departments: [], departmentStats: [], appliedDepartment: '',
  });
  const [refresh, setRefresh] = useState(0);
  const [pending, setPending] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const profile = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const departmentNav = useRef<HTMLElement>(null);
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
        if (!controller.signal.aborted) setData({ ...result, appliedDepartment: department });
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
    selectDepartment('');
    setRefresh((value) => value + 1);
    setNotice('Сотрудник добавлен.');
  }

  function selectDepartment(value: string) {
    setDepartment(value);
    setNotice('');
    if (!value) departmentNav.current?.scrollTo({ left: 0 });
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
        <div className="topbar-inner">
          <Brand />
          <div className="topbar-account">
            <div className="account"><Avatar name={email} /><span title={email}>{email}</span></div>
            <button type="button" className="button ghost logout" disabled={loggingOut} onClick={onLogout}>
              <Icon name="logout" size={17} /> Выйти
            </button>
          </div>
        </div>
      </header>

      <main className="directory-shell">
        {accountError && <p className="error account-error" role="alert">{accountError}</p>}
        <section className="page-heading" aria-labelledby="page-title">
          <div>
            <h1 id="page-title">Список сотрудников</h1>
            {haveStats && <dl className="directory-stats">
              <div><dt><Icon name="people" size={16} />Сотрудники</dt><dd>{total}</dd></div>
              <div><dt><Icon name="departments" size={16} />Отделы</dt><dd>{data.departments.length}</dd></div>
            </dl>}
          </div>
          <EmployeeForm departments={data.departments} onAdded={employeeAdded} onSessionEnd={onSessionEnd} />
        </section>

        <section className="directory-panel" aria-label="Справочник сотрудников">
          <div className="filters">
            <label className="search-field">
              <span className="visually-hidden">Поиск по ФИО</span>
              <Icon name="search" size={18} />
              <input ref={search} type="search" value={query} maxLength={120} autoComplete="off" placeholder="Поиск по ФИО"
                aria-keyshortcuts="Control+k Meta+k" onChange={(event) => { setQuery(event.target.value); setNotice(''); }} />
              {!query && <kbd aria-hidden="true"><Icon name="command" size={12} /> / Ctrl K</kbd>}
            </label>
            <div className="toolbar-actions">
              {filtersActive && <button className="button ghost" type="button" onClick={clearFilters}><Icon name="reset" size={15} />Сбросить</button>}
              <div className="view-toggle" data-view={view} role="group" aria-label="Вид справочника">
                <button type="button" aria-label="Список" aria-pressed={view === 'list'} onClick={() => setView('list')}><Icon name="rows" size={17} /></button>
                <button type="button" aria-label="Карточки" aria-pressed={view === 'cards'} onClick={() => setView('cards')}><Icon name="grid" size={16} /></button>
              </div>
            </div>
          </div>
          <nav ref={departmentNav} className="department-nav" aria-label="Фильтр по отделам">
            <button type="button" aria-pressed={!department} onClick={() => selectDepartment('')}>
              <Icon name="departments" size={15} />Все отделы <span className="filter-count">{total}</span>
            </button>
            {data.departmentStats.map((item) => (
              <button type="button" key={item.department} aria-pressed={department === item.department}
                onClick={() => selectDepartment(item.department)}>
                <DepartmentIcon name={item.department} />{item.department} <span className="filter-count">{item.count}</span>
              </button>
            ))}
          </nav>
          {notice && <p className="notice" role="status"><Icon name="check" size={16} />{notice}</p>}
          {error ? (
            <div className="list-message" role="alert">
              <p>{error}</p><button className="button secondary" type="button" onClick={() => setRefresh((value) => value + 1)}>Повторить</button>
            </div>
          ) : (
            <>
              <div className="results" key={`${view}:${data.appliedDepartment}`} aria-busy={pending}>
                {!pending && !data.employees.length ? (
                  <div className="list-message">
                    <EmptyDirectoryIllustration />
                    <strong>Сотрудники не найдены.</strong><p>Попробуйте изменить запрос или выбрать другой отдел.</p>
                  </div>
                ) : view === 'list' ? (
                  <table role="table">
                    <thead><tr><th scope="col">ФИО</th><th scope="col">Должность</th><th scope="col">Отдел</th></tr></thead>
                    <tbody>
                      {data.employees.map((employee) => (
                        <tr key={employee.id} role="row">
                          <th scope="row" role="rowheader">
                            <button type="button" className="employee-link" aria-haspopup="dialog" onClick={() => openEmployee(employee)}>
                              <Avatar name={employee.fullName} /><span>{employee.fullName}</span>
                              <Icon name="arrow" size={16} />
                            </button>
                          </th>
                          <td className="employee-position" role="cell">{employee.position}</td>
                          <td className="employee-department" role="cell"><DepartmentBadge name={employee.department} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="employee-cards">
                    {data.employees.map((employee) => (
                      <button type="button" key={employee.id} className="employee-card" aria-haspopup="dialog" onClick={() => openEmployee(employee)}>
                        <span className="employee-card-head"><Avatar name={employee.fullName} large /><Icon name="arrow" size={18} /></span>
                        <strong>{employee.fullName}</strong>
                        <span>{employee.position}</span>
                        <DepartmentBadge name={employee.department} />
                      </button>
                    ))}
                  </div>
                )}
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
