import { Nav } from 'rsuite';
import { ArrowLeft } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useUserRole } from '../../features/auth/hooks/useUserRole';
import Button from '../../ui/Button/Button';
import { Button_Style } from '../../ui/Button/Button.types';
import UsersTab from './components/UsersTab';
import RolesTab from './components/RolesTab';
import './style.scss';

type UserManagementTab = 'users' | 'roles';

/**
 * Admin > Users. "Users" tab (teachers and developers): client accounts and
 * their activity. "Roles" tab (developers only): every account and its role.
 * The active tab is kept in the URL (?tab=roles) so it survives a reload.
 */
const UserManagement = () => {
	const { isDev } = useUserRole();
	const [searchParams, setSearchParams] = useSearchParams();
	const activeTab: UserManagementTab =
		isDev && searchParams.get('tab') === 'roles' ? 'roles' : 'users';

	const selectTab = (tab: UserManagementTab) =>
		setSearchParams(tab === 'users' ? {} : { tab }, { replace: true });

	return (
		<div className="user-management">
			<div className="header-section">
				<Button
					label="Back"
					icon={<ArrowLeft size={16} />}
					style={Button_Style.OUTLINED}
					url="/admin"
				/>
				<h1>User Management</h1>
			</div>

			{isDev && (
				<Nav
					appearance="tabs"
					activeKey={activeTab}
					onSelect={(key) => selectTab(key as UserManagementTab)}
					className="user-management__tabs"
				>
					<Nav.Item eventKey="users">Users</Nav.Item>
					<Nav.Item eventKey="roles">Roles</Nav.Item>
				</Nav>
			)}

			{activeTab === 'users' ? <UsersTab /> : <RolesTab />}
		</div>
	);
};

export default UserManagement;
