import { FileText, Layers, LayoutDashboard, Users } from "lucide-react";
import AdminCounterCard from "../features/admin/components/AdminDashboard/AdminCounterCard";
import InfoMessageCard from "../features/admin/components/AdminDashboard/InfoMessageCard";
import QuizzesPerDayChart from "../features/admin/components/AdminDashboard/QuizzesPerDayChart";
import { useUserRole } from "../features/auth/hooks/useUserRole";
import "./Admin.scss";

/** Admin home (route guarded by RoleChecker): key counts, quiz activity and the info message. */
export default function Admin() {
  const { isDev } = useUserRole();

  return (
    <div className="Admin admin-dashboard">
      <div className="container mt-5">
        <div className="admin-dashboard__hero">
          <div className="admin-dashboard__hero-icon">
            <LayoutDashboard size={28} />
          </div>
          <h1 className="admin-dashboard__title">Admin</h1>
        </div>

        <div className="admin-dashboard__counters">
          <AdminCounterCard
            counter="questions"
            label="Questions"
            icon={<FileText size={24} />}
            editUrl="/admin/questions"
          />
          <AdminCounterCard
            counter="users"
            label="Users"
            icon={<Users size={24} />}
            variant="success"
            editUrl={isDev ? "/dev/users" : undefined}
            disabledReason="User management is reserved to developers for now"
          />
          <AdminCounterCard
            counter="modules"
            label="Modules"
            icon={<Layers size={24} />}
            variant="warning"
            editUrl="/admin/modules"
          />
        </div>

        <QuizzesPerDayChart />
        <InfoMessageCard />
      </div>
    </div>
  );
}
