import { useTranslation } from 'react-i18next'
import { setLanguage, type Locale } from '../lib/i18n'

const FOCUS = 'focus-visible:outline focus-visible:outline-primary'

type SegmentProps = {
  locale: Locale
  label: string
  pressed: boolean
  onPress: () => void
}

function Segment({ locale, label, pressed, onPress }: SegmentProps) {
  return (
    <button
      type="button"
      lang={locale}
      aria-pressed={pressed}
      onClick={onPress}
      className={[
        'relative inline-flex min-h-7 items-center rounded-full px-3 py-1 text-small-strong',
        FOCUS,
        // 10px above and below the 28px segment (before:-inset-y-2.5) makes a 48px hit area.
        "before:absolute before:inset-x-0 before:-inset-y-2.5 before:content-['']",
        pressed ? 'bg-surface text-primary shadow-sm' : 'bg-transparent text-muted',
      ].join(' ')}
    >
      {label}
    </button>
  )
}

/** Lao / English switch. Segments are drawn 28px high with a 48px hit area. */
export function LangSwitch() {
  const { i18n, t } = useTranslation()
  const selected: Locale = i18n.language === 'en' ? 'en' : 'lo'

  return (
    // 2px pill padding is not on the 4px spacing scale.
    <div className="inline-flex rounded-full bg-bg p-[2px]">
      <Segment
        locale="lo"
        label={t('arrivals.lang.lo')}
        pressed={selected === 'lo'}
        onPress={() => {
          setLanguage('lo')
        }}
      />
      <Segment
        locale="en"
        label={t('arrivals.lang.en')}
        pressed={selected === 'en'}
        onPress={() => {
          setLanguage('en')
        }}
      />
    </div>
  )
}
