// CertiTrack - Status Badge Component
const StatusBadge = ({ status }) => {
  const styles = {
    pending: 'bg-warning-500/15 text-warning-500 border-warning-500/30',
    approved: 'bg-success-500/15 text-success-500 border-success-500/30',
    rejected: 'bg-danger-500/15 text-danger-500 border-danger-500/30',
    verified: 'bg-success-500/15 text-success-500 border-success-500/30',
    mismatch: 'bg-danger-500/15 text-danger-500 border-danger-500/30',
    inconclusive: 'bg-warning-500/15 text-warning-500 border-warning-500/30',
    needs_review: 'bg-warning-500/15 text-warning-500 border-warning-500/30',
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${styles[status] || styles.pending} capitalize`}>
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
        status === 'approved' || status === 'verified'
          ? 'bg-success-500'
          : status === 'rejected' || status === 'mismatch'
            ? 'bg-danger-500'
            : 'bg-warning-500'
      }`} />
      {status}
    </span>
  );
};

export default StatusBadge;
