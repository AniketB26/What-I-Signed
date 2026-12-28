import { docTypeColors, getDocTypeColor, getSeverityColor, getStatusColor, statusColors } from '../../utils/docTypeColors';

const ink = getDocTypeColor('other');
const cobalt = getSeverityColor('low');
const forest = getStatusColor('ready');
const ochre = getSeverityColor('medium');
const press = getSeverityColor('high');
const colorMap = {
  default: ink,
  ink,
  blue: cobalt,
  cyan: cobalt,
  purple: cobalt,
  cobalt,
  green: forest,
  emerald: forest,
  forest,
  amber: ochre,
  gold: ochre,
  ochre,
  red: press,
  press,
};

export default function Badge({
  children,
  color = 'default',
  docType,
  status,
  size = 'sm',
  className = '',
}) {
  const entry = docType
    ? docTypeColors[docType]
    : status
      ? statusColors[status]
      : colorMap[color];
  const { bg, border, text } = entry || ink;

  const sizeClasses =
    size === 'xs' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`
        inline-flex items-center rounded-none border font-mono font-semibold uppercase tracking-wider
        ${bg} ${border} ${text}
        ${sizeClasses}
        ${className}
      `}
    >
      {children || ((docType || status) && (entry?.label || docType || status))}
    </span>
  );
}
