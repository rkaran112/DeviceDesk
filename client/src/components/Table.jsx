// Thin wrappers that give every table the same look.
export function Table({ headings, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
            {headings.map(({ label, className = '', hidden = false }) => (
              <th key={label} scope="col" className={`px-2 py-2.5 min-[375px]:px-4 font-medium whitespace-nowrap ${className}`}>
                {hidden ? <span className="sr-only">{label}</span> : label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

export function Cell({ className = '', children }) {
  return <td className={`px-2 py-3 min-[375px]:px-4 [overflow-wrap:anywhere] ${className}`}>{children}</td>;
}
