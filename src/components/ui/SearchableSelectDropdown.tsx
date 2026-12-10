import { BookDropdown, type BookDropdownOption } from './BookDropdown';

export type SearchableSelectOption = BookDropdownOption;

interface SearchableSelectDropdownProps {
  id: string;
  label: string;
  value: string;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}

export function SearchableSelectDropdown({
  id,
  label,
  value,
  options,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  error,
  disabled = false,
  className = '',
}: SearchableSelectDropdownProps) {
  return (
    <BookDropdown
      id={id}
      label={label}
      value={value}
      options={options}
      onChange={onChange}
      searchable
      placeholder={placeholder}
      searchPlaceholder={searchPlaceholder}
      emptyMessage={emptyMessage}
      error={error}
      disabled={disabled}
      className={className}
    />
  );
}
