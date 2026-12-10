import { BookDropdown, type BookDropdownOption } from './BookDropdown';

export type SelectOption = BookDropdownOption;

interface SelectDropdownProps {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function SelectDropdown({
  id,
  label,
  value,
  options,
  onChange,
  disabled = false,
  className = '',
}: SelectDropdownProps) {
  return (
    <BookDropdown
      id={id}
      label={label}
      value={value}
      options={options}
      onChange={onChange}
      disabled={disabled}
      className={className}
    />
  );
}
