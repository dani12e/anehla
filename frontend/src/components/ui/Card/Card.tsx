import './Card.css';

interface CardProps {
    className?: string;
    children: React.ReactNode;
}

function Card({ className='', children }: CardProps) {
    return (
        <div className={`card ${className}`}>
            {children}
        </div>
    )
}

export default Card
