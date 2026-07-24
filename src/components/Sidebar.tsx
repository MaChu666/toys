import { useNavigate, useLocation } from "react-router-dom";
import { Menu } from "antd";
import {
  HomeOutlined,
  UnorderedListOutlined,
  PieChartOutlined,
  SettingOutlined,
} from "@ant-design/icons";

const menuItems = [
  { key: "/", icon: <HomeOutlined />, label: "首页" },
  { key: "/bills", icon: <UnorderedListOutlined />, label: "账单" },
  { key: "/statistics", icon: <PieChartOutlined />, label: "统计" },
  { key: "/settings", icon: <SettingOutlined />, label: "设置" },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <Menu
      mode="inline"
      selectedKeys={[location.pathname]}
      items={menuItems}
      onClick={({ key }) => navigate(key)}
      style={{ height: "100%", borderInlineEnd: "none" }}
    />
  );
}
