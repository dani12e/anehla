import './Button.css'

interface ButtonProps {
  type?: 'button' | 'submit' | 'reset'
  children: React.ReactNode
  className?: string
}

function Button({ children, type = 'button', className = '' }: ButtonProps) {
  return (
    <>
      <button type={type} className={`button ${className}`}>
        {children}
      </button>
    </>
  )
}

export default Button
