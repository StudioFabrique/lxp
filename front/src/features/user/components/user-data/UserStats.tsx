import type UsersStats from "../../interfaces/users-stats";
import StatBlock from "../../../../components/UI/stat-block";

const UserStats = ({ stats }: { stats: UsersStats[] | null }) => {
  if (!stats) return null;
  return (
    <ul className="mb-4 grid w-full grid-cols-1 gap-4 md:grid-cols-3">
      {stats.map((item) => (
        <li key={item.stat}>
          <StatBlock label={item.stat} value={item.value} />
        </li>
      ))}
    </ul>
  );
};

export default UserStats;
