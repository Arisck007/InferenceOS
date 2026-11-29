import {
  Accessibility,
  ALargeSmall,
  ArrowUpDown,
  Check,
  Contrast,
  Heading,
  Link,
  Minus,
  MousePointer,
  MousePointer2,
  Pause,
  Plus,
  RotateCcw,
  Type,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useAccessibility } from '../accessibility/context'
import { countActive, LEVELS, type LevelSetting, type ToggleSetting } from '../accessibility/settings'

interface ToggleOption {
  setting: ToggleSetting
  label: string
  icon: LucideIcon
}

const sections: { title: string; toggles: ToggleOption[] }[] = [
  {
    title: 'Readability',
    toggles: [
      { setting: 'readableFont', label: 'Readable font', icon: Type },
      { setting: 'highContrast', label: 'High contrast', icon: Contrast },
    ],
  },
  {
    title: 'Highlight',
    toggles: [
      { setting: 'highlightLinks', label: 'Highlight links', icon: Link },
      { setting: 'highlightHeadings', label: 'Highlight headings', icon: Heading },
    ],
  },
  {
    title: 'Cursor',
    toggles: [
      { setting: 'largeCursor', label: 'Large cursor', icon: MousePointer2 },
      { setting: 'blackCursor', label: 'Black cursor', icon: MousePointer },
    ],
  },
  {
    title: 'Motion',
    toggles: [{ setting: 'pauseAnimations', label: 'Pause animations', icon: Pause }],
  },
]

const levelOptions: { setting: LevelSetting; label: string; icon: LucideIcon }[] = [
  { setting: 'textSize', label: 'Text size', icon: ALargeSmall },
  { setting: 'lineSpacing', label: 'Line spacing', icon: ArrowUpDown },
]

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-secondary">{title}</h3>
      {children}
    </section>
  )
}

function LevelControl({ setting, label, icon: Icon }: (typeof levelOptions)[number]) {
  const { settings, update } = useAccessibility()
  const labels = LEVELS[setting]
  const level = settings[setting]
  const valueId = useId()

  return (
    <div className="flex items-center gap-3 rounded-control border border-line bg-card px-3 py-2">
      <Icon size={20} aria-hidden className="shrink-0 text-brand" />
      <span className="flex-1 font-semibold">{label}</span>
      <button
        type="button"
        aria-label={`Decrease ${label.toLowerCase()}`}
        aria-describedby={valueId}
        disabled={level === 0}
        onClick={() => update({ [setting]: level - 1 })}
        className="flex h-8 w-8 items-center justify-center rounded-badge border border-line hover:bg-hover disabled:opacity-40"
      >
        <Minus size={16} aria-hidden />
      </button>
      <output id={valueId} aria-live="polite" className="w-16 text-center font-mono">
        {labels[level]}
      </output>
      <button
        type="button"
        aria-label={`Increase ${label.toLowerCase()}`}
        aria-describedby={valueId}
        disabled={level === labels.length - 1}
        onClick={() => update({ [setting]: level + 1 })}
        className="flex h-8 w-8 items-center justify-center rounded-badge border border-line hover:bg-hover disabled:opacity-40"
      >
        <Plus size={16} aria-hidden />
      </button>
    </div>
  )
}

function ToggleTile({ setting, label, icon: Icon, wide }: ToggleOption & { wide: boolean }) {
  const { settings, update } = useAccessibility()
  const isOn = settings[setting]

  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={() => update({ [setting]: !isOn })}
      className={`relative flex min-h-[5.5rem] flex-col ${wide ? 'col-span-2' : ''} items-center justify-center gap-2 rounded-control border px-2 py-3 text-center font-semibold ${
        isOn ? 'border-brand bg-brand/15' : 'border-line bg-card hover:bg-hover'
      }`}
    >
      {isOn && (
        <span aria-hidden className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-brand-hover text-white">
          <Check size={12} />
        </span>
      )}
      <Icon size={22} aria-hidden className="text-brand" />
      {label}
    </button>
  )
}

/** Floating accessibility button with a panel of display adjustments. */
export function AccessibilityMenu() {
  const { settings, reset } = useAccessibility()
  const [isOpen, setIsOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const titleId = useId()
  const active = countActive(settings)

  const close = (returnFocus: boolean) => {
    setIsOpen(false)
    if (returnFocus) buttonRef.current?.focus()
  }

  useEffect(() => {
    if (!isOpen) return
    closeRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setIsOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [isOpen])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={active > 0 ? `Accessibility menu, ${active} active` : 'Accessibility menu'}
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-haspopup="dialog"
        title="Accessibility"
        onClick={() => (isOpen ? close(false) : setIsOpen(true))}
        className="fixed bottom-6 left-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand-hover text-white shadow-lg ring-2 ring-white/20 hover:bg-brand-hover/90"
      >
        <Accessibility size={30} aria-hidden />
        {active > 0 && (
          <span aria-hidden className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-canvas bg-warning px-1 font-mono text-xs font-semibold text-black">
            {active}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          data-a11y-menu
          aria-labelledby={titleId}
          className="fixed bottom-24 left-6 z-40 flex max-h-[calc(100vh-8rem)] w-[24rem] flex-col rounded-card border border-line bg-overlay shadow-2xl"
        >
          <header className="flex items-start gap-3 border-b border-line px-5 py-4">
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-hover text-white">
              <Accessibility size={22} />
            </span>
            <div className="flex-1">
              <h2 id={titleId} className="font-heading text-lg font-semibold">
                Accessibility
              </h2>
              <p className="text-secondary">Adjust the display to your needs. Saved on this device.</p>
            </div>
            <button
              ref={closeRef}
              type="button"
              aria-label="Close accessibility menu"
              onClick={() => close(true)}
              className="rounded-badge p-1 text-secondary hover:bg-hover hover:text-primary"
            >
              <X size={20} aria-hidden />
            </button>
          </header>

          <div className="space-y-5 overflow-y-auto px-5 py-4">
            <Section title="Text">
              <div className="space-y-2">
                {levelOptions.map((option) => (
                  <LevelControl key={option.setting} {...option} />
                ))}
              </div>
            </Section>
            {sections.map((section) => (
              <Section key={section.title} title={section.title}>
                <div className="grid grid-cols-2 gap-2">
                  {section.toggles.map((toggle) => (
                    <ToggleTile key={toggle.setting} {...toggle} wide={section.toggles.length === 1} />
                  ))}
                </div>
              </Section>
            ))}
          </div>

          <footer className="border-t border-line px-5 py-3">
            <button
              type="button"
              disabled={active === 0}
              onClick={reset}
              className="flex w-full items-center justify-center gap-2 rounded-control border border-line py-2 font-semibold hover:bg-hover disabled:opacity-40"
            >
              <RotateCcw size={16} aria-hidden />
              Reset all settings
            </button>
          </footer>
        </div>
      )}
    </>
  )
}
