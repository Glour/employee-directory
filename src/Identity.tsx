export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
      Справочник
    </div>
  );
}

export function Avatar({ name, tone = 0, large = false }: { name: string; tone?: number; large?: boolean }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toLocaleUpperCase('ru');
  return <span className={`avatar tone-${tone % 5}${large ? ' avatar-large' : ''}`} aria-hidden="true">{initials}</span>;
}
