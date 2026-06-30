import type { ExportColumn, ExportConfig, ExportFormat } from './types'

import { exportToXlsx } from './xlsx-service'

export type { ExportColumn, ExportConfig, ExportFormat }

/**
 * Unified export service.
 * Dispatches to the correct format-specific handler.
 */
export async function exportData<T>(config: ExportConfig<T>): Promise<void> {
  await exportToXlsx(config)
}
