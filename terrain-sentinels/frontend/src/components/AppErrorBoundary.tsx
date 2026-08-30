import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode };
type State = { error: Error | null };

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Terrain Sentinels UI error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: '100vh', padding: '32px', background: '#0a0d10', color: '#e2e8f0', fontFamily: 'system-ui, sans-serif' }}>
          <h1 style={{ marginTop: 0 }}>Terrain Sentinels could not start</h1>
          <p>The frontend loaded, but a JavaScript error stopped the interface.</p>
          <pre style={{ whiteSpace: 'pre-wrap', padding: '16px', background: '#12171c', borderRadius: '8px', overflow: 'auto' }}>
            {this.state.error.message}
          </pre>
          <p>Open the browser developer console for the full error details.</p>
        </div>
      );
    }
    return this.props.children;
  }
}
