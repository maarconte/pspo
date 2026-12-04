import { FileText, Layers, LayoutDashboard, Star, Users } from "lucide-react";
import Button from "../ui/Button/Button";
import { Button_Style } from "../ui/Button/Button.types";
import AdminCounterCard from "../features/admin/components/AdminDashboard/AdminCounterCard";
import InfoMessageCard from "../features/admin/components/AdminDashboard/InfoMessageCard";
import QuizActivityChart from "../features/admin/components/AdminDashboard/QuizActivityChart";
import "./Admin.scss";

/** Admin home (route guarded by RoleChecker): key counts, quiz activity and the info message. */
export default function Admin() {
  return (
    <div className="Admin admin-dashboard">
      <div className="container mt-5">
        <div className="admin-dashboard__hero">
          <div className="admin-dashboard__hero-icon">
            <LayoutDashboard size={28} />
          </div>
          <h1 className="admin-dashboard__title">Admin</h1>
          <Button
            label="ROTI"
            icon={<Star size={16} />}
            style={Button_Style.OUTLINED}
            url="/admin/roti"
            className="admin-dashboard__hero-action"
          />
        </div>

        <div className="admin-dashboard__counters">
          <AdminCounterCard
            counter="modules"
            label="Modules"
            icon={<Layers size={24} />}
            variant="warning"
            url="/admin/modules"
          />
          <AdminCounterCard
            counter="questions"
            label="Questions"
            icon={<FileText size={24} />}
            url="/admin/questions"
          />
          <AdminCounterCard
            counter="users"
            label="Users"
            icon={<Users size={24} />}
            variant="success"
            url="/admin/users"
          />
        </div>

        <QuizActivityChart />
        <InfoMessageCard />
      </div>
    </div>
  );
}
