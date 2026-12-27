import type { MessageKey } from './i18n'
import type { DossierTab } from './types'

export const dossierTabMessages: Record<DossierTab, { tab: MessageKey; step: MessageKey; description: MessageKey }> = {
  general: { tab: 'general', step: 'stepGeneral', description: 'stepGeneralDesc' },
  legal: { tab: 'legal', step: 'stepLegal', description: 'stepLegalDesc' },
  sales: { tab: 'sales', step: 'stepSales', description: 'stepSalesDesc' },
  storage: { tab: 'storage', step: 'stepStorage', description: 'stepStorageDesc' },
  delegates: { tab: 'delegates', step: 'stepDelegates', description: 'stepDelegatesDesc' },
}
