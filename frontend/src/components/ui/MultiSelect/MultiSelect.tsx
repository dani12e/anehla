import { useState } from 'react';
import './MultiSelect.css';
import { ChevronDown } from 'lucide-react';

interface Option {
    value: string;
    label: string;
}

interface MultiSelectProps {
    options: Option[];
    placeholder?: string;
}

function MultiSelect({
    options,
    placeholder = 'Select options',
}: MultiSelectProps) {
    const [selected, setSelected] = useState<string[]>([]);
    const [open, setOpen] = useState(false);

    function handleChange(value: string) {
        setSelected((current) =>
            current.includes(value)
                ? current.filter((item) => item !== value)
                : [...current, value]
        );
    }

    const selectedLabels = options
        .filter((option) => selected.includes(option.value))
        .map((option) => option.label)
        .join(', ');

    return (
        <div className="multi-select">
            <button
                type="button"
                className="multi-select__trigger"
                onClick={() => setOpen(!open)}
            >
                <span>
                    {selectedLabels || placeholder}
                </span>

                <ChevronDown
                    size={20}
                    className={open ? 'multi-select__icon multi-select__icon--open' : 'multi-select__icon'}
                />
            </button>

            {open && (
                <div className="multi-select__menu">
                    {options.map((option) => (
                        <label key={option.value}>
                            <input
                                type="checkbox"
                                checked={selected.includes(option.value)}
                                onChange={() => handleChange(option.value)}
                            />

                            {option.label}
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
}

export default MultiSelect;