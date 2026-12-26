import { Component, type ReactNode } from 'react'

/** Saved data is untouched by a display error, so say that and offer a restart. */
export class ErrorScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="empty">
        <p>Something went wrong on this screen. Your saved data is still on this device.</p>
        <button type="button" className="primary" onClick={() => location.reload()}>
          Reopen the app
        </button>
      </main>
    )
  }
}
