import { OptionButton } from './OptionButton'

export type OptionTone = 'idle' | 'correct' | 'wrong' | 'reveal-correct'

export function optionTone(
  index: number,
  correctIndex: number,
  playerChoice: number | null,
  playerCorrect: boolean | null,
  revealing: boolean,
): OptionTone {
  if (playerChoice === index && playerCorrect === true) return 'correct'
  if (playerChoice === index && playerCorrect === false) return 'wrong'
  if ((playerCorrect === false || (revealing && playerChoice === null)) && index === correctIndex) {
    return 'reveal-correct'
  }
  return 'idle'
}

interface QuestionCardProps {
  eyebrow: string
  prompt: string
  options: string[]
  correctIndex: number
  playerChoice?: number | null
  playerCorrect?: boolean | null
  botChoice?: number | null
  revealing?: boolean
  disabled?: boolean
  onSelect?: (index: number) => void
}

/**
 * The single source of truth for question presentation. The match arena renders
 * it live; the Admin Forge renders it as a preview with the same props.
 */
export function QuestionCard({
  eyebrow,
  prompt,
  options,
  correctIndex,
  playerChoice = null,
  playerCorrect = null,
  botChoice = null,
  revealing = false,
  disabled = false,
  onSelect,
}: QuestionCardProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-2xl md:p-7">
      <p className="text-[11px] uppercase tracking-[0.28em] text-zinc-500">{eyebrow}</p>
      <h2 className="mt-2 font-display text-2xl leading-snug text-white md:text-[32px]">
        {prompt || 'Your question prompt appears here.'}
      </h2>
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((option, index) => (
          <OptionButton
            key={`${index}-${option}`}
            index={index}
            label={option || `Option ${'ABCD'[index]}`}
            disabled={disabled}
            tone={optionTone(index, correctIndex, playerChoice, playerCorrect, revealing)}
            botPicked={botChoice === index}
            onSelect={(value) => onSelect?.(value)}
          />
        ))}
      </div>
    </div>
  )
}
