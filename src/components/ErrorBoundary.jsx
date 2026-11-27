import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an unhandled exception:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 h-full pl-[92px] pr-space-lg py-space-lg flex flex-col items-center justify-center text-center bg-surface">
          <div className="p-space-lg max-w-md w-full bg-surface-container-lowest rounded-2xl border border-error-container shadow-sm space-y-space-md">
            <div className="w-14 h-14 rounded-2xl bg-error-container/40 text-error flex items-center justify-center mx-auto shadow-xs">
              <span className="material-symbols-outlined text-[32px]">warning</span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-sm font-semibold text-on-surface">
                {this.props.title || 'Workspace Error Encountered'}
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-1.5">
                Something unexpected happened while rendering this view. Your other workspaces remain intact.
              </p>
            </div>
            {this.state.error?.message && (
              <div className="p-3 bg-surface-container-low rounded-xl text-left font-code-sm text-[11px] text-error overflow-x-auto max-h-24">
                {this.state.error.message}
              </div>
            )}
            <div className="flex justify-center gap-3 pt-1">
              <button
                onClick={this.handleReset}
                className="px-4 py-2 rounded-xl glass-icon-btn-active text-on-primary font-label-md text-body-sm shadow-xs transition-all"
              >
                Reload Workspace
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

