import "./ProfileModuleTabs.scss";

import { Nav } from "rsuite";
import { getFormationLabel } from "../../../../utils/helpers/formationLabel";
import { ALL_MODULES_TAB } from "../../utils/sessionList";

interface ProfileModuleTabsProps {
  /** Formations with at least one session. */
  modules: string[];
  activeTab: string;
  onSelect: (tab: string) => void;
}

/** "All" + one tab per module, filtering every stats section of the profile. */
export default function ProfileModuleTabs({
  modules,
  activeTab,
  onSelect,
}: ProfileModuleTabsProps) {
  return (
    <div className="profile-module-tabs">
      <Nav
        appearance="subtle"
        activeKey={activeTab}
        onSelect={(key) => onSelect(String(key))}
      >
        <Nav.Item eventKey={ALL_MODULES_TAB}>All</Nav.Item>
        {modules.map((module) => (
          <Nav.Item key={module} eventKey={module}>
            {getFormationLabel(module)}
          </Nav.Item>
        ))}
      </Nav>
    </div>
  );
}
