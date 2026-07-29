import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Button } from "./Button";

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-4">
          <Link to="/" className="text-lg font-bold text-brand-700">
            AllSkill
          </Link>
          <Link to="/requests" className="text-sm font-medium text-gray-600 hover:text-gray-900">
            Requests
          </Link>
        </div>

        <nav className="flex items-center gap-3">
          {user ? (
            <>
              <span className="text-sm text-gray-600">
                Hi, <span className="font-medium text-gray-900">{user.displayName}</span>
              </span>
              <Link to="/skills/new">
                <Button variant="secondary">Upload Skill</Button>
              </Link>
              <Link to="/dashboard/creator">
                <Button variant="secondary">Dashboard</Button>
              </Link>
              <Link to="/wallet">
                <Button variant="secondary">Wallet</Button>
              </Link>
              {user.isAdmin && (
                <Link to="/admin">
                  <Button variant="secondary">Admin</Button>
                </Link>
              )}
              <Link to="/profile">
                <Button variant="secondary">Profile</Button>
              </Link>
              <Button variant="ghost" onClick={handleLogout}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost">Log in</Button>
              </Link>
              <Link to="/register">
                <Button>Sign up</Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
