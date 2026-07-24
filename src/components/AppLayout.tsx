import { Layout } from "antd";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

const { Sider, Content } = Layout;

export default function AppLayout() {
  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider
        width={180}
        theme="light"
        style={{ borderRight: "1px solid #f0f0f0", paddingTop: 8 }}
      >
        <div
          style={{
            textAlign: "center",
            padding: "16px 0",
            fontSize: 18,
            fontWeight: "bold",
            color: "#1677ff",
          }}
        >
          记账app
        </div>
        <Sidebar />
      </Sider>
      <Layout>
        <Content style={{ padding: 24, overflow: "auto" }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
