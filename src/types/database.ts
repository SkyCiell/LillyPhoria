export type UserRole = 'admin' | 'student';

export type TransactionStatus =
  | 'pending'
  | 'borrowed'
  | 'returned'
  | 'rejected';

export type TransactionDisplayStatus = TransactionStatus | 'overdue';

export interface Profile {
  id: number;
  full_name: string;
  email: string;
  student_number: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface BookType {
  id: number;
  name: string;
  description: string | null;
}

export interface Genre {
  id: number;
  name: string;
}

export interface BookSeries {
  id: number;
  title: string;
  original_title: string | null;
  description: string | null;
  country: string | null;
}

export interface BookCatalogMeta {
  types: BookType[];
  genres: Genre[];
  series: BookSeries[];
}

export interface Book {
  id: number;
  series_id: number | null;
  series_title: string | null;
  type_id: number;
  type_name: string;
  volume_number: number;
  title: string;
  author: string;
  illustrator: string | null;
  publisher: string | null;
  release_year: number | null;
  synopsis: string;
  cover_url: string | null;
  isbn: string | null;
  age_rating: string | null;
  stock: number;
  available_stock: number;
  genres: string[];
  genre_ids: number[];
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: number;
  user_id: number;
  book_id: number;
  borrowing_date: string | null;
  due_date: string | null;
  return_date: string | null;
  status: TransactionStatus;
  is_overdue?: boolean;
  is_returned_late?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface TransactionWithRelations extends Transaction {
  user: Pick<
    Profile,
    'id' | 'full_name' | 'email' | 'student_number' | 'role'
  > | null;
  book: Pick<
    Book,
    'id' | 'isbn' | 'title' | 'author' | 'type_name' | 'cover_url' | 'available_stock' | 'stock'
  > | null;
}

export interface BookFilters {
  search?: string;
  typeId?: number | 'all';
  genreId?: number | 'all';
  availability?: 'all' | 'available' | 'out_of_stock';
  sortBy?: 'title_asc' | 'title_desc' | 'newest' | 'year_desc' | 'available_desc';
  page?: number;
  pageSize?: number;
}

export interface TransactionFilters {
  search?: string;
  status?: TransactionDisplayStatus | 'all' | 'active';
  overdueOnly?: boolean;
  sortBy?: 'created_desc' | 'created_asc' | 'due_asc' | 'due_desc' | 'borrowing_desc';
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DailyCirculationPoint {
  date: string;
  label: string;
  borrowed: number;
  returned: number;
}

export interface CategoryDistributionPoint {
  category: string;
  bookCount: number;
  totalCopies: number;
  availableCopies: number;
}

export interface AdminDashboardSummary {
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  totalMembers: number;
  currentlyBorrowed: number;
  overdueCount: number;
  pendingCount: number;
  returnedCount: number;
  lateReturnsCount: number;
  recentTransactions: TransactionWithRelations[];
  pendingTransactions: TransactionWithRelations[];
  overdueTransactions: TransactionWithRelations[];
  circulationTrend: DailyCirculationPoint[];
  categoryDistribution: CategoryDistributionPoint[];
}

export interface MemberListItem extends Profile {
  activeLoansCount: number;
  totalTransactionsCount: number;
}

export type ChapterStatus = 'draft' | 'published';

export interface Chapter {
  id: number;
  novel_id: number;
  chapter_number: number;
  title: string;
  content: string;
  publication_status: ChapterStatus;
  created_at: string;
  updated_at: string;
}

export interface ChapterNavigation {
  position: number;
  total: number;
  prev_chapter_number: number | null;
  next_chapter_number: number | null;
}

export interface ReadingProgress {
  id: number;
  user_id: number;
  novel_id: number;
  chapter_id: number | null;
  chapter_number: number | null;
  chapter_title: string | null;
  last_read_position: number;
  updated_at: string;
}

export interface ChapterPayload {
  chapter_number: number;
  title: string;
  content: string;
  publication_status: ChapterStatus;
}
