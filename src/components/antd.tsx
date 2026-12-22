"use client";

import { StyleProvider } from "@ant-design/cssinjs";
import { ConfigProvider, App as AntdApp } from "antd";
import idID from "antd/locale/id_ID";
import dayjs from "dayjs";
import "dayjs/locale/id";

dayjs.locale("id");

/** Tema Ant Design diselaraskan ke token bo-* (sumber: file Wonder akuntansi). */
export function AntdProvider({ children }: { children: React.ReactNode }) {
  return (
    <StyleProvider layer>
      <ConfigProvider
        locale={idID}
        theme={{
          cssVar: { prefix: "ant" },
          token: {
            colorPrimary: "#2e62ff",
            colorInfo: "#2e62ff",
            colorSuccess: "#288a26",
            colorWarning: "#d48806",
            colorError: "#cb272f",
            colorText: "#17191f",
            colorTextSecondary: "#6b7280",
            colorBorder: "#e8eaf0",
            colorBgContainer: "#ffffff",
            colorBgLayout: "#f3f4f8",
            borderRadius: 8,
            fontFamily: "var(--font-poppins), ui-sans-serif, system-ui, sans-serif",
          },
        }}
      >
        <AntdApp>{children}</AntdApp>
      </ConfigProvider>
    </StyleProvider>
  );
}
