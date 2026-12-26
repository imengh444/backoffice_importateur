import { LanguageRounded } from '@mui/icons-material'
import type { Language } from '../i18n'

const languageLabels: Record<Language, string> = { ar: 'ع', fr: 'FR', en: 'EN' }

type LanguageSwitchProps = {
  language: Language
  label: string
  onChange: (language: Language) => void
  className?: string
}

export function LanguageSwitch({ language, label, onChange, className = '' }: LanguageSwitchProps) {
  return (
    <div className={`lang-switch ${className}`.trim()} role="group" aria-label={label}>
      <LanguageRounded className="lang-globe" />
      {(['ar', 'fr', 'en'] as const).map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          className={`lang-btn ${language === code ? 'active' : ''}`}
          aria-pressed={language === code}
          onClick={() => onChange(code)}
        >
          {languageLabels[code]}
        </button>
      ))}
    </div>
  )
}
