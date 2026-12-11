import { Icon } from './Icon';

export function Brand() {
  return <div className="brand"><span className="brand-mark"><Icon name="people" size={20} /></span>Справочник</div>;
}

export function Avatar({ name, large = false }: { name: string; large?: boolean }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toLocaleUpperCase('ru');
  return <span className={large ? 'avatar avatar-large' : 'avatar'} aria-hidden="true">{initials}</span>;
}
