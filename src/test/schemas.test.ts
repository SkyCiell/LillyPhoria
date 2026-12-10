import { describe, expect, it } from 'vitest';
import {
  adminCreateBorrowSchema,
  bookFormSchema,
  borrowRequestSchema,
  loginSchema,
  memberCreateSchema,
  registerSchema,
} from '../lib/schemas';
import { getDefaultDueDateInput, toDateInputValue } from '../lib/date';

describe('Validation schemas', () => {
  it('validates login credentials strictly', () => {
    expect(
      loginSchema.safeParse({
        email: 'admin@lillyphoria.sch.id',
        password: 'Password1',
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({ email: 'not-an-email', password: '123' }).success
    ).toBe(false);
  });

  it('rejects mismatched passwords during registration', () => {
    const result = registerSchema.safeParse({
      fullName: 'Nadia Kusuma',
      studentNumber: 'STD-2026-001',
      email: 'nadia@lillyphoria.sch.id',
      password: 'Password1',
      confirmPassword: 'Password2',
    });
    expect(result.success).toBe(false);
  });

  it('validates digital_library book fields and rejects invalid stock or release year', () => {
    const valid = bookFormSchema.safeParse({
      title: 'Violet Evergarden Vol. 1',
      typeId: 1,
      seriesId: '1',
      volumeNumber: 1,
      author: 'Kana Akatsuki',
      illustrator: 'Akiko Takase',
      publisher: 'KA Esuma Bunko',
      releaseYear: '2015',
      isbn: '9784907064433',
      ageRating: '13+',
      stock: 5,
      synopsis: 'Auto Memory Doll drama.',
      coverUrl: '',
      genreIds: [3, 5],
    });
    expect(valid.success).toBe(true);

    const invalid = bookFormSchema.safeParse({
      title: '',
      typeId: 0,
      seriesId: '',
      volumeNumber: 1,
      author: 'Author',
      illustrator: '',
      publisher: 'Pub',
      releaseYear: '1850',
      isbn: '123',
      ageRating: '',
      stock: -2,
      synopsis: '',
      coverUrl: '',
      genreIds: [],
    });
    expect(invalid.success).toBe(false);
  });

  it('enforces borrow dates, 30-day cap, quantity limits, and rejects impossible years', () => {
    const today = toDateInputValue(new Date());

    expect(
      borrowRequestSchema.safeParse({
        borrowingDate: today,
        dueDate: getDefaultDueDateInput(7),
        quantity: 1,
      }).success
    ).toBe(true);

    expect(
      borrowRequestSchema.safeParse({
        borrowingDate: '2020-01-01',
        dueDate: getDefaultDueDateInput(7),
        quantity: 1,
      }).success
    ).toBe(false);

    expect(
      borrowRequestSchema.safeParse({
        borrowingDate: today,
        dueDate: today,
        quantity: 1,
      }).success
    ).toBe(false);

    expect(
      borrowRequestSchema.safeParse({
        borrowingDate: today,
        dueDate: getDefaultDueDateInput(45),
        quantity: 1,
      }).success
    ).toBe(false);

    expect(
      borrowRequestSchema.safeParse({
        borrowingDate: today,
        dueDate: getDefaultDueDateInput(7),
        quantity: 2,
      }).success
    ).toBe(false);

    expect(
      adminCreateBorrowSchema.safeParse({
        userId: 1,
        bookId: 2,
        borrowingDate: today,
        dueDate: getDefaultDueDateInput(7),
        quantity: 1,
        borrowerName: 'Nadia Kusuma',
        borrowerEmail: 'nadia@lillyphoria.sch.id',
      }).success
    ).toBe(true);

    expect(
      bookFormSchema.safeParse({
        title: 'Test',
        typeId: 1,
        seriesId: '',
        volumeNumber: 1,
        author: 'Author',
        illustrator: '',
        publisher: '',
        releaseYear: '0001',
        isbn: '',
        ageRating: '',
        stock: 1,
        synopsis: '',
        coverUrl: '',
        genreIds: [],
      }).success
    ).toBe(false);
  });

  it('validates admin member creation payload', () => {
    expect(
      memberCreateSchema.safeParse({
        fullName: 'Rafi Pratama',
        studentNumber: 'STD-2026-002',
        email: 'rafi@school.sch.id',
        password: 'Password1',
        role: 'student',
      }).success
    ).toBe(true);
  });
});
