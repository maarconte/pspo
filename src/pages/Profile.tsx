import { useUserStore } from "../stores/useUserStore";
import { useQuizHistory } from "../hooks/useQuizHistory";
import ProfileHeader from "../features/quiz/components/ProfileHeader/ProfileHeader";
import ProfileContent from "../features/quiz/components/ProfileContent/ProfileContent";

export default function Profile() {
  const user = useUserStore((state) => state.user);
  const { data: history, isLoading, error, refetch } = useQuizHistory();

  if (!user) {
    return (
      <div className="container mt-5 text-center">
        <h2>Please log in to view your profile.</h2>
      </div>
    );
  }

  return (
    <div className="Profile">
      <div className="container mt-5">
        <ProfileHeader user={user} />

        <hr />

        <ProfileContent
          userId={user.uid}
          history={history}
          isLoading={isLoading}
          error={error}
          refetch={refetch}
          getReviewPath={(sessionId) => `/profile/quizzes/${sessionId}`}
        />
      </div>
    </div>
  );
}
