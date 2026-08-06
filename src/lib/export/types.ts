/** Defines a column for export, extracting a cell value from a data row */
export interface ExportColumn<T> {
  /** Function to extract the cell value from a row */
  accessor: (row: T) => null | number | string | undefined
  /**
   * Optional display format hint.
   * - 'percentage': column contains percentage values; exported as plain numbers (no "%" symbol, no rounding)
   */
  format?: 'percentage'
  /** Column header text */
  header: string
  /** Optional value type for formatting */
  type?: 'date' | 'number' | 'string'
}

/** Configuration for a single report export */
export interface ExportConfig<T> {
  /** Column definitions */
  columns: ExportColumn<T>[]
  /** All data rows (already filtered and sorted) */
  data: T[]
  /** Unique report key (used for file naming) */
  reportKey: string
  /** Report title (appears in XLSX sheet name) */
  title: string
}

/** Supported export format (only XLSX) */
export type ExportFormat = 'xlsx'
