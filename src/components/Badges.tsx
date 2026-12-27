import type { DelegateRequestStatus, SlotStatus, SlotType } from '../data/types';
import { Icon } from './Icon';

export function SlotTypeBadge({ type, group }: { type: SlotType; group?: string }) {
  const label = group ? `${type} • ${group}` : type;

  if (type === 'CM') {
    return (
      <span className="status-pattern-cm inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container font-label text-label-sm whitespace-nowrap shrink-0">
        <Icon name="menu_book" size={13} className="pattern-icon" />
        <span>{label}</span>
      </span>
    );
  }
  if (type === 'TD') {
    return (
      <span className="status-pattern-td inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm whitespace-nowrap shrink-0">
        <Icon name="groups" size={13} className="pattern-icon" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="status-pattern-tp inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-tertiary-container text-light-on-tertiary-container dark:bg-dark-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-sm whitespace-nowrap shrink-0">
      <Icon name="computer" size={13} className="pattern-icon" />
      <span>{label}</span>
    </span>
  );
}

export function SlotStatusBadge({ status }: { status: SlotStatus }) {
  if (status === 'Maintenu') {
    return (
      <span className="status-pattern-success inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container dark:bg-[#0B4622] dark:text-[#D7F3E0] font-label text-label-sm whitespace-nowrap shrink-0">
        <Icon name="check_circle" size={13} className="pattern-icon" />
        <span>{status}</span>
      </span>
    );
  }
  if (status === 'Salle modifiée' || status === 'Reporté') {
    return (
      <span className="status-pattern-warning inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm whitespace-nowrap shrink-0">
        <Icon
          name={status === 'Salle modifiée' ? 'swap_horiz' : 'schedule'}
          size={13}
          className="pattern-icon"
        />
        <span>{status}</span>
      </span>
    );
  }
  return (
    <span className="status-pattern-error inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-label text-label-sm whitespace-nowrap shrink-0">
      <Icon name="cancel" size={13} className="pattern-icon" />
      <span>{status}</span>
    </span>
  );
}

export function DelegateStatusBadge({ status }: { status: DelegateRequestStatus }) {
  if (status === 'Validé') {
    return (
      <span className="status-pattern-success inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container dark:bg-[#0B4622] dark:text-[#D7F3E0] font-label text-label-sm whitespace-nowrap shrink-0">
        <Icon name="check_circle" size={13} className="pattern-icon" />
        <span>Validé</span>
      </span>
    );
  }
  if (status === 'En attente') {
    return (
      <span className="status-pattern-warning inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm whitespace-nowrap shrink-0">
        <Icon name="schedule" size={13} className="pattern-icon" />
        <span>En attente</span>
      </span>
    );
  }
  return (
    <span className="status-pattern-error inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-label text-label-sm whitespace-nowrap shrink-0">
      <Icon name="cancel" size={13} className="pattern-icon" />
      <span>Refusé</span>
    </span>
  );
}
