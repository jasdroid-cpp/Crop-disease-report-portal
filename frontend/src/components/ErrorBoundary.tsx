import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

// Keeps the portal usable if a page throws while it renders.
// The user sees a short message and a reload button, not a blank page.
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container-page py-24 text-center">
          <h1 className="text-2xl font-bold text-ink">
            Something went wrong on this page
          </h1>
          <p className="mt-3 text-muted">
            Please reload the page. Your account and reports are not affected.
          </p>
          <button
            type="button"
            className="btn-primary mt-8"
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
