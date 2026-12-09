// Names are text nodes only, each isolated so that a direction character cannot
// reorder the rest of the cell. Refused names are model text: quoted, in the
// danger color, and free to wrap anywhere inside their own cell.
export function ToolNames({
  names,
  refused,
}: {
  names: string[];
  refused: boolean;
}) {
  if (names.length === 0) {
    return <span className="text-text-secondary">Nenhuma</span>;
  }

  return (
    <ul
      className={`max-w-full min-w-0 font-mono text-xs leading-5 ${
        refused ? "text-danger [overflow-wrap:anywhere]" : "break-words"
      }`}
    >
      {names.map((name, index) => (
        // Repeats are kept, so the position is the identity.
        <li key={index}>
          {refused ? '"' : null}
          <bdi>{name}</bdi>
          {refused ? '"' : null}
        </li>
      ))}
    </ul>
  );
}
