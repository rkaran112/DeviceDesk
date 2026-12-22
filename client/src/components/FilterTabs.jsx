export default function FilterTabs({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full overflow-x-auto rounded-md border border-slate-300 bg-white p-0.5 shadow-xs">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`rounded-[5px] px-2.5 py-1.5 sm:px-3 font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600 ${
            option.value === value ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
