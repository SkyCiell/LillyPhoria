import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { BookOpeningSplash } from '../components/ui/BookOpeningSplash';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StatusBadge, StockStatusChip } from '../components/ui/StatusBadge';
import { Pagination } from '../components/ui/Pagination';
import { QuantitySelector } from '../components/ui/QuantitySelector';
import { SearchableSelectDropdown } from '../components/ui/SearchableSelectDropdown';
import { SelectDropdown } from '../components/ui/SelectDropdown';
import { sanitizePostgrestFilter } from '../services/bookService';

describe('UI components and service helpers', () => {
  it('sanitizes PostgREST filter special characters safely', () => {
    expect(sanitizePostgrestFilter('Austen, (Pride)%*')).toBe('Austen   Pride');
  });

  it('renders readable status badges including late returns', () => {
    render(
      <div>
        <StatusBadge status="pending" />
        <StatusBadge status="returned" returnedLate />
        <StockStatusChip available={3} stock={5} />
        <StockStatusChip available={0} stock={2} />
      </div>
    );

    expect(screen.getByText('Pending Review')).toBeInTheDocument();
    expect(screen.getByText('Returned Late')).toBeInTheDocument();
    expect(screen.getByText('3 / 5 available')).toBeInTheDocument();
    expect(screen.getByText('Out of stock')).toBeInTheDocument();
  });

  it('handles ConfirmDialog Escape key and confirm action', () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();

    render(
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={onConfirm}
        title="Delete Book"
        message="Are you sure?"
        confirmLabel="Confirm Delete"
      />
    );

    fireEvent.click(screen.getByText('Confirm Delete'));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('triggers page navigation callbacks in Pagination', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        page={2}
        totalPages={4}
        totalItems={35}
        pageSize={10}
        onPageChange={onPageChange}
      />
    );

    expect(screen.getByText('Showing 11 to 20 of 35 records')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Next'));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('supports keyboard navigation, mouse selection, and outside-click close in SelectDropdown', () => {
    const onChange = vi.fn();
    render(
      <div>
        <button type="button">Outside target</button>
        <SelectDropdown
          id="test-sort"
          label="Sort Order"
          value="title_asc"
          options={[
            { value: 'title_asc', label: 'Title (A to Z)' },
            { value: 'newest', label: 'Recently Added' },
            { value: 'year_desc', label: 'Release Year (Newest)' },
          ]}
          onChange={onChange}
        />
      </div>
    );

    const trigger = screen.getByRole('combobox', { name: 'Sort Order' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Keyboard open + ArrowDown + Enter selects second option
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('newest');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Click open + outside click closes
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    fireEvent.mouseDown(screen.getByText('Outside target'));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('filters options in SearchableSelectDropdown and enforces bounds in QuantitySelector', () => {
    const onSelectBook = vi.fn();
    const onQtyChange = vi.fn();

    render(
      <div>
        <SearchableSelectDropdown
          id="test-book-select"
          label="Available Book *"
          value="1"
          options={[
            {
              value: '1',
              label: 'Frieren: Beyond Journey’s End Vol. 1',
              subtitle: 'Kanehito Yamada · Manga',
            },
            {
              value: '2',
              label: 'Lord of the Mysteries',
              subtitle: 'Cuttlefish · Web Novel',
            },
          ]}
          onChange={onSelectBook}
        />
        <QuantitySelector
          id="test-qty"
          label="Quantity"
          value={1}
          min={1}
          max={1}
          onChange={onQtyChange}
        />
      </div>
    );

    const bookTrigger = screen.getByRole('combobox', {
      name: 'Available Book *',
    });
    fireEvent.click(bookTrigger);
    const searchInput = screen.getByLabelText('Search Available Book *');
    fireEvent.change(searchInput, { target: { value: 'Mysteries' } });
    const listbox = screen.getByRole('listbox');
    expect(
      within(listbox).queryByText('Frieren: Beyond Journey’s End Vol. 1')
    ).not.toBeInTheDocument();
    fireEvent.mouseDown(within(listbox).getByText('Lord of the Mysteries'));
    expect(onSelectBook).toHaveBeenCalledWith('2');

    expect(screen.getByLabelText('Decrease quantity')).toBeDisabled();
    expect(screen.getByLabelText('Increase quantity')).toBeDisabled();
  });

  it('keeps BookOpeningSplash open until app is ready and calls onComplete after sequence', () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();

    const { rerender } = render(
      <BookOpeningSplash ready={false} onComplete={onComplete} />
    );

    expect(
      screen.getByRole('status', { name: 'Opening LillyPhoria library' })
    ).toBeInTheDocument();
    expect(screen.getByText('LillyPhoria')).toBeInTheDocument();

    // Advance past animation & slow-network threshold while still not ready
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByText('Preparing the reading room…')).toBeInTheDocument();

    // Mark app ready and allow exit transition to finish
    rerender(<BookOpeningSplash ready={true} onComplete={onComplete} />);
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
  });
});
