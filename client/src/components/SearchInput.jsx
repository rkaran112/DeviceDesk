import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';

const TYPING_DELAY_MS = 300;

// Waits until the user stops typing, so we do not call the API on every key.
export default function SearchInput({ label, onSearch }) {
  const [text, setText] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => onSearch(text.trim()), TYPING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, onSearch]);

  return (
    <div className="relative order-last w-full sm:order-none sm:w-80">
      <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="control pl-9"
      />
    </div>
  );
}
