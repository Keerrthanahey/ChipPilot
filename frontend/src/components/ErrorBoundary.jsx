import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#080d18",
            color: "#f5f7fb",
            fontFamily: "Inter, sans-serif",
            padding: 40,
          }}
        >
          <div
            style={{
              maxWidth: 480,
              textAlign: "center",
              padding: 40,
              borderRadius: 16,
              border: "1px solid rgba(239,68,68,0.3)",
              background: "rgba(239,68,68,0.05)",
            }}
          >
            <h2 style={{ marginBottom: 12, fontSize: 22 }}>
              Something went wrong
            </h2>
            <p style={{ color: "#a1aec3", fontSize: 14, marginBottom: 20 }}>
              {this.state.error?.message || "An unexpected error occurred."}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = "/";
              }}
              style={{
                padding: "12px 24px",
                borderRadius: 8,
                border: "none",
                background: "#557cff",
                color: "white",
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
