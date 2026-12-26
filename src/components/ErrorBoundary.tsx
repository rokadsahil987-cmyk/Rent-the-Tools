import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled app error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while syncing your rental ledger.';
      if (this.state.message.includes('Quota exceeded')) {
        friendly = 'Daily database usage quota was reached. Please try again tomorrow after midnight Pacific.';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Your session does not have permission to access this data. Please sign in again with a verified Google account.';
      }

      return (
        <div className="min-h-screen industrial-canvas text-ink flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface border border-surface-border rounded-[8px] p-6 flex flex-col gap-4 panel-shadow">
            <h2 className="font-display text-[1.25rem] font-bold text-ink uppercase tracking-[-0.01em]">
              Unable to Load Ledger
            </h2>
            <p className="font-body text-[0.875rem] text-ink-muted leading-relaxed">
              {friendly}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="self-start px-4 py-2.5 min-h-[40px] bg-accent text-white rounded-[4px] font-mono text-[0.78rem] font-bold uppercase tracking-[0.05em] hover:bg-accent-hover transition-colors cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
