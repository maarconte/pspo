import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import StatCard, { type StatCardVariant } from "../../../../ui/StatCard/StatCard";
import { useAdminCount } from "../../hooks/useAdminDashboard";
import type { AdminCounter } from "../../types/dashboard.types";

interface AdminCounterCardProps {
  counter: AdminCounter;
  label: string;
  icon: ReactNode;
  variant?: StatCardVariant;
  /** Admin page the whole card links to. */
  url: string;
}

/** Dashboard indicator: total of one collection; the whole card links to its admin page. */
export default function AdminCounterCard({
  counter,
  label,
  icon,
  variant = "info",
  url,
}: AdminCounterCardProps) {
  const { data, isLoading, isError } = useAdminCount(counter);
  const value = isLoading ? "…" : isError ? "—" : data;

  return (
    <Link
      to={url}
      className="admin-dashboard__counter"
      data-counter={counter}
    >
      <StatCard
        icon={icon}
        value={value}
        label={label}
        variant={variant}
        action={
          <span className="admin-dashboard__counter-arrow" aria-hidden="true">
            <ArrowRight size={18} />
          </span>
        }
      />
    </Link>
  );
}
