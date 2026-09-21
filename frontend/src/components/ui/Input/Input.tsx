import './Input.css'

interface InputProps {
    type?: 'text' | 'password' | 'email'
    placeholder?: string
    value?: string
    name?: string
    className?: string
}

function Input({type = 'text', placeholder, value, name, className = ''}: InputProps) {
    return (
        <>
            <input
                className={`input ${className}`}
                type={type}
                placeholder={placeholder}
                value={value}
                name={name} />
        </>
    )
}

export default Input
