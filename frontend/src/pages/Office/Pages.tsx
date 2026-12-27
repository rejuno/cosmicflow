// AS PÁGINAS DE UMA LISTA. Com uma só, não aparece
type Props = {
  label: string;
  page: number;
  last: number;
  names?: [string, string];
  onPage: (page: number) => void;
};

export default function Pages(props: Props) {
  const { label, page, last, names = ["Anterior", "Próxima"], onPage } = props;
  if (last <= 1) return null;
  return (
    <nav className="activities__pages" aria-label={label}>
      <button type="button" className="btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        {names[0]}
      </button>
      <span aria-live="polite">
        Página {page} de {last}
      </span>
      <button
        type="button"
        className="btn"
        disabled={page >= last}
        onClick={() => onPage(page + 1)}
      >
        {names[1]}
      </button>
    </nav>
  );
}
