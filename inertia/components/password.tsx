import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'

export function Password(props: ComponentProps<'input'>) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <span className="password-field">
      <input maxLength={256} {...props} type={visible ? 'text' : 'password'} />
      <button
        type="button"
        aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        onClick={() => setVisible(!visible)}
      >
        <Icon size={20} />
      </button>
    </span>
  )
}
