import { Component } from "react";
import { useLocation } from "react-router-dom";

// Catches a render error anywhere below it and shows a recovery screen
// instead of a blank white page. `resetKey` clears the error, so moving to
// another page (the location key changes) gives that page a fresh start.
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
    this.handleRetry = this.handleRetry.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    if (this.props.onError) {
      this.props.onError(error, info);
    } else {
      console.error("Happend hit an unexpected error", error, info?.componentStack);
    }
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  handleRetry() {
    this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="auth-page" role="alert">
        <div className="auth-card">
          <a href="/" className="auth-card__logo">
            <span className="nav__logo-hap">HAPP</span>
            <span className="nav__logo-end">END</span>
          </a>
          <h1>Something went wrong</h1>
          <p className="planner-form-sub">
            This page hit an unexpected error. Your saved trips are safe. Try again, or head back home.
          </p>
          <button type="button" className="planner-submit" onClick={this.handleRetry}>
            Try again
          </button>
          <a
            href="/"
            className="planner-form-sub"
            style={{ display: "block", textAlign: "center", marginTop: "0.75rem" }}
          >
            Back to home
          </a>
        </div>
      </div>
    );
  }
}

// Route-aware wrapper: resets the boundary whenever the user navigates.
export default function RouteErrorBoundary({ children }) {
  const location = useLocation();
  return <ErrorBoundary resetKey={location.key}>{children}</ErrorBoundary>;
}
