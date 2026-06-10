import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const location = useLocation();

  // Not authenticated → send to login with return path
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Role-based access — if allowedRoles specified and user's role not in list
  if (allowedRoles && allowedRoles.length > 0 && user && !allowedRoles.includes(user.role) && !user.isSuperAdmin) {
    return <Navigate to="/app/dashboard" replace />;
  }

  return children;
};

ProtectedRoute.propTypes = {
  children:     PropTypes.node.isRequired,
  allowedRoles: PropTypes.arrayOf(PropTypes.string),
};
ProtectedRoute.defaultProps = {
  allowedRoles: undefined,
};

export default ProtectedRoute;
