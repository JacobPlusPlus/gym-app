import './ActionButton.css';

const ActionButton = ({
  children,
  label,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled = false,
  className = '',
  ...rest
}) => {
  const content = children ?? label;

  return (
    <button
      type={type}
      className={`action-btn action-btn--${variant} ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
      {...rest}
    >
      {content}
    </button>
  );
};

export default ActionButton;
