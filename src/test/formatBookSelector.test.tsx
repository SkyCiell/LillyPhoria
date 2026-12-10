import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FormatBookSelector } from '../components/books/FormatBookSelector';
import type { BookType } from '../types/database';

const allFormats: BookType[] = [
  { id: 1, name: 'Light Novel', description: null },
  { id: 2, name: 'Web Novel', description: null },
  { id: 3, name: 'Manga', description: null },
  { id: 4, name: 'Manhwa', description: null },
  { id: 5, name: 'Manhua', description: null },
  { id: 6, name: 'Donghua Novel', description: null },
];

function Harness({ onChange }: { onChange: (val: number | 'all') => void }) {
  const [selected, setSelected] = useState<number | 'all'>('all');
  return (
    <FormatBookSelector
      bookTypes={allFormats}
      selectedTypeId={selected}
      onSelectType={(next) => {
        setSelected(next);
        onChange(next);
      }}
    />
  );
}

describe('FormatBookSelector', () => {
  it('renders all 7 formats across the open book pages and updates selection on click', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    const expectedLabels = [
      'All Formats',
      'Light Novel',
      'Web Novel',
      'Manga',
      'Manhwa',
      'Manhua',
      'Donghua Novel',
    ];

    for (const label of expectedLabels) {
      expect(screen.getByRole('tab', { name: label })).toBeInTheDocument();
    }

    expect(
      screen.getByRole('tab', { name: 'All Formats' })
    ).toHaveAttribute('aria-selected', 'true');

    allFormats.forEach((fmt) => {
      const tab = screen.getByRole('tab', { name: fmt.name });
      fireEvent.click(tab);
      expect(onChange).toHaveBeenCalledWith(fmt.id);
      expect(tab).toHaveAttribute('aria-selected', 'true');
    });

    fireEvent.click(screen.getByRole('tab', { name: 'All Formats' }));
    expect(onChange).toHaveBeenLastCalledWith('all');
  });

  it('supports keyboard navigation across formats', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    const allTab = screen.getByRole('tab', { name: 'All Formats' });
    allTab.focus();
    fireEvent.keyDown(allTab, { key: 'ArrowRight' });

    expect(onChange).toHaveBeenCalledWith(1);
    expect(
      screen.getByRole('tab', { name: 'Light Novel' })
    ).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(screen.getByRole('tab', { name: 'Light Novel' }), {
      key: 'End',
    });
    expect(onChange).toHaveBeenLastCalledWith(6);
  });
});
