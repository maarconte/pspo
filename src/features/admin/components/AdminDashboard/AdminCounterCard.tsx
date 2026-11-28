import type { ReactNode } from "react";
import { Pencil } from "lucide-react";
import Button from "../../../../ui/Button/Button";
import { Button_Style } from "../../../../ui/Button/Button.types";
import StatCard, { type StatCardVariant } from "../../../../ui/StatCard/StatCard";
import { useAdminCount } from "../../hooks/useAdminDashboard";
import type { AdminCounter } from "../../types/dashboard.types";

interface AdminCounterCardProps {
  counter: AdminCounter;
  label: string;
  icon: ReactNode;
  variant?: StatCardVariant;
  /** Page opened by the "Edit" button; leave out to disable the button. */
  editUrl?: string;
  /** Tooltip shown on the disabled "Edit" button. */
  disabledReason?: string;
}

/** Dashboard indicator: total of one collection + an "Edit" shortcut to its admin page. */
export default function AdminCounterCard({
  counter,
  label,
  icon,
  variant = "info",
  editUrl,
  disabledReason,
}: AdminCounterCardProps) {
  const { data, isLoading, isError } = useAdminCount(counter);
  const value = isLoading ? "…" : isError ? "—" : data;

  return (
    <div className="admin-dashboard__counter" data-counter={counter}>
      <StatCard icon={icon} value={value} label={label} variant={variant} />
      <Button
        label="Edit"
        icon={<Pencil size={14} />}
        style={Button_Style.OUTLINED}
        url={editUrl}
        disabled={!editUrl}
        title={!editUrl ? disabledReason : undefined}
        aria-label={`Edit ${label.toLowerCase()}`}
      />
    </div>
  );
}
