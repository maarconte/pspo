import { ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useAdminUserProfile, useUserQuizHistory } from "../features/admin/hooks/useAdminUsers";
import ProfileHeader from "../features/quiz/components/ProfileHeader/ProfileHeader";
import ProfileContent from "../features/quiz/components/ProfileContent/ProfileContent";
import { Loader } from "../ui";
import Button from "../ui/Button/Button";
import { Button_Style } from "../ui/Button/Button.types";

/** Read-only profile of any user, for teachers and developers (route guarded by RoleChecker). */
export default function AdminUserProfile() {
  const { uid } = useParams<{ uid: string }>();
  const navigate = useNavigate();
  const profile = useAdminUserProfile(uid);
  const history = useUserQuizHistory(uid);

  return (
    <div className="Profile">
      <div className="container mt-5">
        <div className="mb-3">
          <Button
            label="Back"
            icon={<ArrowLeft size={16} />}
            style={Button_Style.OUTLINED}
            onClick={() => navigate("/admin/users")}
          />
        </div>

        {profile.isLoading && <Loader />}
        {profile.isError && (
          <div className="alert alert-danger">An error occurred while retrieving this user.</div>
        )}
        {profile.isSuccess && !profile.data && (
          <div className="alert alert-warning">This user does not exist.</div>
        )}

        {profile.data && (
          <>
            <ProfileHeader user={profile.data.user} readOnly />
            <hr />
            <ProfileContent
              userId={profile.data.user.uid}
              history={history.data}
              isLoading={history.isLoading}
              error={history.error}
              refetch={history.refetch}
              getReviewPath={(sessionId) => `/admin/users/${uid}/quizzes/${sessionId}`}
              readOnly
            />
          </>
        )}
      </div>
    </div>
  );
}
