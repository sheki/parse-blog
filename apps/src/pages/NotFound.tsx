import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { TuftePage } from "@/components/TufteShell";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <TuftePage
      plate="Error 404"
      title="Page Not Found"
      subtitle={`No plate corresponds to the route “${location.pathname}”.`}
    >
      <p className="mt-0 mb-6">
        Return to the main catalogue to select one of the five available instruments.
      </p>
      <Link to="/" className="vdqi-btn vdqi-btn-primary">
        Return to Index
      </Link>
    </TuftePage>
  );
};

export default NotFound;
