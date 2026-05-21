// CertiTrack - Reusable Stats Card
const StatsCard = ({ icon: Icon, label, value, color = 'primary', trend }) => {
  const colors = {
    primary: 'from-primary-500/20 to-primary-600/5 border-primary-500/20 text-primary-400',
    accent: 'from-accent-500/20 to-accent-600/5 border-accent-500/20 text-accent-400',
    success: 'from-success-500/20 to-success-500/5 border-success-500/20 text-success-400',
    warning: 'from-warning-500/20 to-warning-500/5 border-warning-500/20 text-warning-400',
    danger: 'from-danger-500/20 to-danger-500/5 border-danger-500/20 text-danger-400',
  };

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${colors[color]} border p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-primary-600 font-medium">{label}</p>
          <p className="text-3xl font-bold text-primary-900 mt-2">{value}</p>
          {trend && <p className="text-xs mt-2 text-success-400">↑ {trend}</p>}
        </div>
        {Icon && (
          <div className={`p-3 rounded-xl bg-gradient-to-br ${colors[color].replace('text-', 'from-').split(' ')[0]}/30`}>
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsCard;
