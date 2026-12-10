export interface MysqlErrorLike {
  code?: string;
  errno?: number;
  sqlMessage?: string;
  message?: string;
}

export function isMysqlError(error: unknown): error is MysqlErrorLike {
  return typeof error === 'object' && error !== null;
}

export function getMysqlHttpError(
  error: unknown,
  fallback = 'Database operation failed.'
): { status: number; message: string } {
  if (!isMysqlError(error)) {
    return { status: 500, message: fallback };
  }

  if (error.code === 'ER_DUP_ENTRY' || error.errno === 1062) {
    return {
      status: 409,
      message: error.sqlMessage || 'Duplicate record conflict.',
    };
  }

  if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
    return {
      status: 409,
      message:
        'Record is referenced by existing borrowing transactions and cannot be deleted.',
    };
  }

  // SIGNAL SQLSTATE '45000' in MySQL stored procedures
  if (error.errno === 1644 || error.code === 'ER_SIGNAL_EXCEPTION') {
    const msg = error.sqlMessage || error.message || fallback;
    if (msg.toLowerCase().includes('not found')) {
      return { status: 404, message: msg };
    }
    if (msg.toLowerCase().includes('not authorized')) {
      return { status: 403, message: msg };
    }
    if (msg.toLowerCase().includes('already')) {
      return { status: 409, message: msg };
    }
    return { status: 400, message: msg };
  }

  if (error.code === 'ER_CHECK_CONSTRAINT_VIOLATED' || error.errno === 3819) {
    return {
      status: 400,
      message: error.sqlMessage || 'Submitted data failed validation rules.',
    };
  }

  return {
    status: 500,
    message: error.message || fallback,
  };
}

export function toMysqlDateOnly(input: string | Date): string {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date provided.');
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatMysqlDateField(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === 'string') {
    return val.slice(0, 10);
  }
  if (val instanceof Date) {
    const year = val.getUTCFullYear();
    const month = String(val.getUTCMonth() + 1).padStart(2, '0');
    const day = String(val.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return String(val).slice(0, 10);
}

export function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Date) return val.toISOString();
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(str)) {
    return new Date(`${str.replace(' ', 'T')}Z`).toISOString();
  }
  return new Date(str).toISOString();
}
