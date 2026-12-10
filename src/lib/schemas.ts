import { z } from 'zod';

const currentMaxYear = new Date().getFullYear() + 1;

function parseStrictIsoDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day || year < 1901 || year > 2100) return null;
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

function getLocalToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Enter a valid email address.'),
  password: z
    .string()
    .min(1, 'Password is required.')
    .min(6, 'Password must be at least 6 characters.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(150, 'Full name must be at most 150 characters.'),
    studentNumber: z
      .string()
      .trim()
      .max(30, 'Student number must be at most 30 characters.'),
    email: z
      .string()
      .trim()
      .min(1, 'Email address is required.')
      .email('Enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
      .regex(/[0-9]/, 'Password must contain at least one number.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const profileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(150, 'Full name must be at most 150 characters.'),
  studentNumber: z
    .string()
    .trim()
    .max(30, 'Student number must be at most 30 characters.'),
});

export type ProfileUpdateValues = z.infer<typeof profileUpdateSchema>;

export const bookFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Book title is required.')
    .max(200, 'Book title must be at most 200 characters.'),
  typeId: z.coerce
    .number({ invalid_type_error: 'Select a valid book format.' })
    .int()
    .positive('Book type is required.'),
  seriesId: z.string(),
  volumeNumber: z.coerce
    .number({ invalid_type_error: 'Volume must be a number.' })
    .min(0.1, 'Volume number must be greater than 0.')
    .max(999, 'Volume number is too high.'),
  author: z
    .string()
    .trim()
    .min(1, 'Author name is required.')
    .max(150, 'Author name must be at most 150 characters.'),
  illustrator: z
    .string()
    .trim()
    .max(150, 'Illustrator name must be at most 150 characters.'),
  publisher: z
    .string()
    .trim()
    .max(150, 'Publisher must be at most 150 characters.'),
  releaseYear: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      const year = Number(val);
      return Number.isInteger(year) && year >= 1901 && year <= currentMaxYear;
    }, `Release year must be between 1901 and ${currentMaxYear}.`),
  isbn: z
    .string()
    .trim()
    .refine(
      (val) =>
        val === '' ||
        (val.length >= 10 && val.length <= 30 && /^[0-9Xx-]+$/.test(val)),
      'ISBN must be 10 to 30 characters (digits, hyphens, or X).'
    ),
  ageRating: z
    .string()
    .trim()
    .max(20, 'Age rating must be at most 20 characters.'),
  stock: z.coerce
    .number({ invalid_type_error: 'Stock quantity must be a number.' })
    .int('Stock quantity must be a whole number.')
    .min(0, 'Stock quantity cannot be negative.')
    .max(9999, 'Stock quantity is unrealistically high.'),
  synopsis: z
    .string()
    .trim()
    .max(4000, 'Synopsis must be at most 4000 characters.'),
  coverUrl: z
    .string()
    .trim()
    .max(500, 'Cover URL is too long.'),
  genreIds: z.array(z.number().int().positive()),
});

export type BookFormValues = z.infer<typeof bookFormSchema>;

const borrowingDateField = z
  .string()
  .min(1, 'Please select a borrowing date.')
  .refine((value) => parseStrictIsoDate(value) !== null, {
    message: 'Enter a valid borrowing date.',
  })
  .refine((value) => {
    const parsed = parseStrictIsoDate(value);
    return parsed !== null && parsed.getTime() >= getLocalToday().getTime();
  }, 'Borrowing date cannot be in the past.');

const dueDateField = z
  .string()
  .min(1, 'Please select a return due date.')
  .refine((value) => parseStrictIsoDate(value) !== null, {
    message: 'Enter a valid return due date.',
  });

const quantityField = z.coerce
  .number({ invalid_type_error: 'Quantity must be a number.' })
  .int('Quantity must be a whole number.')
  .min(1, 'Minimum borrowing quantity is 1 copy.')
  .max(1, 'Maximum 1 copy per active loan for each title.');

function validateBorrowDates(
  data: { borrowingDate: string; dueDate: string },
  ctx: z.RefinementCtx
) {
  const borrow = parseStrictIsoDate(data.borrowingDate);
  const due = parseStrictIsoDate(data.dueDate);
  if (!borrow || !due) return;

  if (due.getTime() <= borrow.getTime()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Return date must be after the borrowing date.',
      path: ['dueDate'],
    });
    return;
  }

  const maxDue = new Date(borrow);
  maxDue.setDate(maxDue.getDate() + 30);
  if (due.getTime() > maxDue.getTime()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Borrowing duration cannot exceed 30 days.',
      path: ['dueDate'],
    });
  }
}

export const borrowRequestSchema = z
  .object({
    borrowingDate: borrowingDateField,
    dueDate: dueDateField,
    quantity: quantityField,
  })
  .superRefine(validateBorrowDates);

export type BorrowRequestValues = z.infer<typeof borrowRequestSchema>;

export const memberCreateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(150, 'Full name must be at most 150 characters.'),
  studentNumber: z
    .string()
    .trim()
    .max(30, 'Student number must be at most 30 characters.'),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Temporary password must be at least 8 characters.')
    .regex(/[A-Za-z]/, 'Password must include at least one letter.')
    .regex(/[0-9]/, 'Password must include at least one number.'),
  role: z.enum(['student', 'admin']),
});

export type MemberCreateValues = z.infer<typeof memberCreateSchema>;

export const memberEditSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(150, 'Full name must be at most 150 characters.'),
  studentNumber: z
    .string()
    .trim()
    .max(30, 'Student number must be at most 30 characters.'),
  role: z.enum(['student', 'admin']),
  isActive: z.boolean(),
});

export type MemberEditValues = z.infer<typeof memberEditSchema>;

export const adminCreateBorrowSchema = z
  .object({
    userId: z.coerce.number().int().positive('Please select a registered member.'),
    bookId: z.coerce.number().int().positive('Please select an available book.'),
    borrowingDate: borrowingDateField,
    dueDate: dueDateField,
    quantity: quantityField,
    borrowerName: z
      .string()
      .trim()
      .min(2, 'Borrower full name is required.'),
    borrowerEmail: z
      .string()
      .trim()
      .min(1, 'Borrower email is required.')
      .email('Borrower must have a valid email address.'),
  })
  .superRefine(validateBorrowDates);

export type AdminCreateBorrowValues = z.infer<typeof adminCreateBorrowSchema>;
