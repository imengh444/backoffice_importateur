import { createContext, useContext } from 'react'
import { messages, type Language, type MessageKey } from './i18n'

export type I18nValue = {
  language: Language
  rtl: boolean
  t: (key: MessageKey) => string
}

export const createI18nValue = (language: Language): I18nValue => ({
  language,
  rtl: language === 'ar',
  t: (key) => messages[language][key],
})

export const I18nContext = createContext<I18nValue>(createI18nValue('ar'))

export const useI18n = () => useContext(I18nContext)
