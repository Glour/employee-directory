import { Icon, type IconName } from './Icon';

const departmentStyles = new Map<string, { tone: string; icon: IconName }>([
  ['разработка', { tone: 'blue', icon: 'code' }],
  ['персонал', { tone: 'plum', icon: 'people' }],
  ['финансы', { tone: 'green', icon: 'chart' }],
  ['эксплуатация', { tone: 'sand', icon: 'tool' }],
]);
const departmentTones = ['blue', 'plum', 'green', 'sand', 'slate', 'teal'];

function departmentStyle(name: string) {
  const key = name.trim().normalize('NFC').toLocaleLowerCase('ru').replaceAll('ё', 'е');
  const known = departmentStyles.get(key);
  if (known) return known;
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  return { tone: departmentTones[hash % departmentTones.length], icon: 'departments' as const };
}

export function Brand() {
  return <div className="brand"><img className="brand-mark" src="/directory.svg" width="36" height="36" alt="" />Справочник</div>;
}

export function Avatar({ name, large = false }: { name: string; large?: boolean }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toLocaleUpperCase('ru');
  return <span className={large ? 'avatar avatar-large' : 'avatar'} aria-hidden="true">{initials}</span>;
}

export function DepartmentIcon({ name }: { name: string }) {
  return <Icon name={departmentStyle(name).icon} size={14} />;
}

export function DepartmentBadge({ name }: { name: string }) {
  const { tone, icon } = departmentStyle(name);
  return <span className="department" data-tone={tone}><Icon name={icon} size={14} /><span>{name}</span></span>;
}
