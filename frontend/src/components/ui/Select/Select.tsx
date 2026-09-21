import type React from "react";
import './Select.css';

interface SelectOption {
    value: string
    label: string
}

interface SelectProps {
    options: SelectOption[];
    value?: string;
    onChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void;
    className?: string;
    disabled?: boolean;
    placeholder?: string;
}

function Select({ value, onChange, className='', disabled, options, placeholder }: SelectProps) {
    return (
        <>
            <select
                value={value}
                className={`select ${className}`}
                disabled={disabled}
                onChange={onChange}>
                <option value=''>{placeholder}</option>

                {options.map((option) => {
                    return(
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>

                )})}
            </select >
        </>
    )
}

export default Select
