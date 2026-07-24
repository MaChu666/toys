import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Result, Button, Space } from "antd";
import "./index.css";
import "./App.css";
import App from "./App.tsx";
import ErrorBoundary from "./components/ErrorBoundary";
import { initDatabase } from "./db";

// Redirect to tauri:dev if accessed in browser
function NotTauriScreen() {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        background: "#f5f5f5",
      }}
    >
      <Result
        status="info"
        title="需要使用 Tauri 桌面模式运行"
        subTitle="当前是在浏览器中直接访问 Vite 开发服务器，但记账app 需要 Tauri 后端环境才能启动数据库。"
        extra={
          <Space direction="vertical" size="middle" align="center">
            <Button
              type="primary"
              size="large"
              onClick={() => window.open("https://tauri.app", "_blank")}
            >
              了解 Tauri
            </Button>
            <div
              style={{
                background: "#f0f0f0",
                padding: "12px 20px",
                borderRadius: 6,
                fontFamily: "monospace",
                fontSize: 14,
              }}
            >
              npm run tauri:dev
            </div>
            <div style={{ color: "#999", fontSize: 13 }}>
              或在终端中运行以上命令启动桌面应用
            </div>
          </Space>
        }
      />
    </div>
  );
}

const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

if (isTauri) {
  initDatabase()
    .then(() => {
      createRoot(document.getElementById("root")!).render(
        <StrictMode>
          <ErrorBoundary>
            <App />
          </ErrorBoundary>
        </StrictMode>,
      );
    })
    .catch((err) => {
      console.error("Database init failed:", err);
      createRoot(document.getElementById("root")!).render(
        <StrictMode>
          <ErrorBoundary>
            <App />
          </ErrorBoundary>
        </StrictMode>,
      );
    });
} else {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <NotTauriScreen />
    </StrictMode>,
  );
}
