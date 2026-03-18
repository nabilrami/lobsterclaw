import { useId } from 'react';
import { useRecentPaths } from '../../hooks/useRecentPaths';

type Props = {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  className?: string;
};

const COMMON_PATHS = ['.', '~', '/tmp'];

export function PathInput({ value, onChange, onBlur, placeholder = '/path/to/dir', className = '' }: Props) {
  const listId = useId();
  const { recentPaths, addPath } = useRecentPaths();

  const suggestions = [
    ...recentPaths,
    ...COMMON_PATHS.filter((p) => !recentPaths.includes(p)),
  ];

  const handleBlur = () => {
    if (value.trim()) addPath(value.trim());
    onBlur?.();
  };

  return (
    <>
      <input
        type="text"
        list={listId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={handleBlur}
        placeholder={placeholder}
        className={className}
        spellCheck={false}
        autoComplete="off"
      />
      <datalist id={listId}>
        {suggestions.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>
    </>
  );
}
