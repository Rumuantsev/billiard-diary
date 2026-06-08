export function PageTitle({ title, subtitle, eyebrow = 'Тренер' }: { title: string; subtitle: string; eyebrow?: string }) {
  return (
    <div className="page-title">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </div>
  );
}