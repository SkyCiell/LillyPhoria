/**
 * Splits a MySQL script containing optional `DELIMITER //` / `DELIMITER ;`
 * blocks and `--` line comments into individual executable SQL statements.
 */
export function splitSqlStatements(sql: string): string[] {
  const lines = sql.replace(/\r\n/g, '\n').split('\n');
  let delimiter = ';';
  let buffer = '';
  const statements: string[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed === '' || trimmed.startsWith('--')) {
      continue;
    }

    const delimiterMatch = /^DELIMITER\s+(\S+)$/i.exec(trimmed);
    if (delimiterMatch?.[1]) {
      delimiter = delimiterMatch[1];
      continue;
    }

    buffer += `${rawLine}\n`;

    if (trimmed.endsWith(delimiter)) {
      const idx = buffer.lastIndexOf(delimiter);
      const stmt = buffer.slice(0, idx).trim();
      if (stmt.length > 0) {
        statements.push(stmt);
      }
      buffer = '';
    }
  }

  const leftover = buffer.trim();
  if (leftover.length > 0) {
    statements.push(leftover);
  }

  return statements;
}
