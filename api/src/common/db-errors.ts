export function isDuplicateEntry(error: unknown): boolean {
  const candidate = error as {
    code?: string;
    driverError?: { code?: string };
  };
  return (
    candidate?.code === 'ER_DUP_ENTRY' ||
    candidate?.driverError?.code === 'ER_DUP_ENTRY'
  );
}
